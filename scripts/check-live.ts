/**
 * Asks public servers, and fails when something in their answers is not read, is not the same after
 * writing it, or when the URLs and filters that are made do not find what they
 * should.
 *
 * It is not a part of `npm run check`, so that a server being down never blocks a change. Run it with
 * `npm run check:live`, which builds the packages first.
 */
import { isDeepStrictEqual } from "node:util";
import process from "node:process";

import { toGeoJson } from "@gml-ts/geojson";
import { parseGml } from "@gml-ts/parser";
import { filterXml, getFeatureXml, type Predicate } from "@wfs-ts/filter";
import {
  buildCapabilities,
  findOperation,
  parseCapabilities,
  parseException,
  parseResultInfo,
  parseStoredQueries,
  parseStoredQueryDescriptions,
} from "@wfs-ts/parser";
import {
  describeFeatureTypeUrl,
  describeStoredQueriesUrl,
  getCapabilitiesUrl,
  getFeatureUrl,
  type GetFeatureOptions,
  listStoredQueriesUrl,
  nextStartIndex,
  storedQueryUrl,
} from "@wfs-ts/request";
import type { FilterCapabilities } from "@wfs-ts/wfs20";
import { saxAdapter } from "@xmlez/adapter-sax";

import { checkFilters } from "./check-live/filters.ts";
import { checkFields, checkTypes } from "./check-live/schema.ts";
import { type Server, SERVERS } from "./check-live/servers.ts";

const TIMEOUT_MS = 30_000;
const MOST_PAGES = 10;
const SHOWN = 10;
const WGS84 = "urn:ogc:def:crs:EPSG::4326";
const BY_ID = "urn:ogc:def:query:OGC-WFS::GetFeatureById";

async function get(url: string): Promise<string> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  // The status is not looked at: an exception says more, and the parsers throw it.
  return (await fetch(url, { signal, headers: { "user-agent": "wfs-check" } })).text();
}

async function post(url: string, body: string): Promise<string> {
  const headers = { "content-type": "text/xml", "user-agent": "wfs-check" };
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  return (await fetch(url, { method: "POST", body, headers, signal })).text();
}

type Query = NonNullable<Server["query"]>;
type Check = (problem: string) => unknown;

/** Where a server takes GetFeature, and what its filters have. */
interface Offer {
  readonly getUrl: string;
  readonly postUrl: string;
  readonly filters: FilterCapabilities | undefined;
  readonly typeNames: readonly string[];
}

/** Checks that the capabilities are read whole. */
async function checkCapabilities(url: string, tell: Check): Promise<Offer> {
  const onReport = ({ message, path }: { message: string; path: string }): unknown =>
    tell(`${message}: ${path}`);
  const document = parseCapabilities(await get(getCapabilitiesUrl(url)), saxAdapter, { onReport });
  const again = parseCapabilities(buildCapabilities(document, saxAdapter), saxAdapter);
  if (!isDeepStrictEqual(again, document)) {
    tell("the capabilities are not the same after writing them");
  }
  const { getUrl, postUrl } = findOperation(document, "GetFeature") ?? {};
  if (getUrl === undefined || postUrl === undefined) {
    tell("GetFeature has no URL for GET or none for POST");
  }
  return {
    getUrl: getUrl ?? url,
    postUrl: postUrl ?? url,
    filters: document.Filter_Capabilities,
    typeNames: (document.FeatureTypeList?.FeatureType ?? []).map(({ Name }) => Name),
  };
}

/** Checks the stored queries, and that one of them gives the feature `id`. */
async function checkStoredQueries(url: string, id: string, tell: Check): Promise<void> {
  const [list, descriptions, feature] = await Promise.all([
    get(listStoredQueriesUrl(url)),
    get(describeStoredQueriesUrl(url)),
    get(storedQueryUrl(url, { id: BY_ID, parameters: { ID: id } })),
  ]);
  const ids = parseStoredQueries(list, saxAdapter).map((query) => query.id);
  const described = parseStoredQueryDescriptions(descriptions, saxAdapter);
  if (!ids.includes(BY_ID) || !described.some((query) => query.id === BY_ID)) {
    tell(`no stored query ${BY_ID}`);
  }
  if (!feature.includes(`"${id}"`)) {
    tell(`the stored query does not give ${id}`);
  }
}

const featuresIn = (xml: string) => toGeoJson(parseGml(xml, saxAdapter)).features;

/** The identifiers of the features from `startIndex` on, asked for in pages. */
async function idsFrom(
  url: string,
  options: GetFeatureOptions,
  pagesLeft = MOST_PAGES,
): Promise<readonly string[]> {
  const xml = await get(getFeatureUrl(url, options));
  const ids = featuresIn(xml).map(({ id }) => String(id));
  const startIndex = nextStartIndex(options, parseResultInfo(xml, saxAdapter));
  return startIndex === undefined || pagesLeft <= 1
    ? ids
    : [...ids, ...(await idsFrom(url, { ...options, startIndex }, pagesLeft - 1))];
}

/** Checks that all pages together have as many features as there are, and none of them twice. */
async function checkPages(url: string, query: Query, total: number, tell: Check): Promise<void> {
  const { typeName, sortBy, pageSize: count } = query;
  if (count === undefined) {
    return;
  }
  const options = { typeName, srsName: WGS84, count, startIndex: 0, ...(sortBy && { sortBy }) };
  const ids = await idsFrom(url, options);
  if (ids.length !== total || new Set(ids).size !== total) {
    tell(
      `the pages have ${ids.length} features, ${new Set(ids).size} of them different, of ${total}`,
    );
  }
}

/** Checks that the box finds features, but not all of them. Gives one. */
async function checkBox(
  url: string,
  query: Query,
  total: number,
  tell: Check,
): Promise<{ readonly id: string; readonly properties: readonly string[] }> {
  const { typeName, bbox } = query;
  const box = { typeName, srsName: WGS84, bbox };
  const [xml, hits] = await Promise.all([
    get(getFeatureUrl(url, { ...box, count: 1 })),
    get(getFeatureUrl(url, { ...box, hitsOnly: true })),
  ]);
  const { matched = 0 } = parseResultInfo(hits, saxAdapter);
  const features = featuresIn(xml);
  if (features.length !== 1 || matched === 0 || matched >= total) {
    tell(`the box has ${matched} of ${total} features, and gave ${features.length}`);
  }
  const { id, properties } = features[0] ?? {};
  return { id: String(id), properties: Object.keys(properties ?? {}) };
}

/** How many features fit `filter`. Both ways to send it have to give the same, where both work. */
async function countOf(
  offer: Offer,
  { typeName, onlyPost = false }: Query,
  filter: Predicate,
): Promise<number> {
  const options = { typeName, hitsOnly: true };
  const url = getFeatureUrl(offer.getUrl, { ...options, filter: filterXml(filter, saxAdapter) });
  const answers = await Promise.all([
    post(offer.postUrl, getFeatureXml({ ...options, filter }, saxAdapter)),
    ...(onlyPost ? [] : [get(url)]),
  ]);
  const [sent, inUrl = sent] = answers.map((xml) => parseResultInfo(xml, saxAdapter).matched);
  if (sent === undefined || inUrl !== sent) {
    throw new Error(`${inUrl} features with GET, and ${sent} with POST`);
  }
  return sent;
}

/** Checks the operations for the features of one type. */
async function checkFeatures(offer: Offer, query: Query, tell: Check): Promise<void> {
  const { getUrl: url, filters } = offer;
  const { typeName, fields, bbox } = query;
  const [hits, schema, exception] = await Promise.all([
    get(getFeatureUrl(url, { typeName, hitsOnly: true })),
    get(describeFeatureTypeUrl(url, { typeNames: [typeName] })),
    get(getFeatureUrl(url, { typeName: "nope" })),
  ]);
  if (parseException(exception, saxAdapter).Exception.length === 0) {
    tell("no exception for a type that does not exist");
  }
  const { matched: total = 0 } = parseResultInfo(hits, saxAdapter);
  const [{ id, properties }] = await Promise.all([
    checkBox(url, query, total, tell),
    checkPages(url, query, total, tell),
  ]);
  checkFields(schema, typeName, fields, properties, tell);
  const [, operators = 0] = await Promise.all([
    checkStoredQueries(url, id, tell),
    filters &&
      checkFilters(
        filters,
        { fields, bbox, total, id },
        (filter) => countOf(offer, query, filter),
        tell,
      ),
  ]);
  console.log(`  ${typeName}: ${total} features, ${operators} kinds of filters`);
}

/** What is wrong with a server. One that does not answer has a problem too. */
async function problemsOf({ url, query, manyTypes = false }: Server): Promise<readonly string[]> {
  const problems: string[] = [];
  const tell: Check = (problem) => problems.push(problem);
  try {
    const offer = await checkCapabilities(url, tell);
    await Promise.all([
      manyTypes || checkTypes(offer.typeNames, describeFeatureTypeUrl(url), get, tell),
      query && checkFeatures(offer, query, tell),
    ]);
  } catch (error) {
    tell(error instanceof Error ? error.message : String(error));
  }
  return problems;
}

const results = await Promise.all(
  SERVERS.map(async (server) => ({ name: server.name, problems: await problemsOf(server) })),
);
for (const { name, problems } of results) {
  console.log(`${name}: ${problems.length === 0 ? "good" : `${problems.length} problems`}`);
  for (const problem of problems.slice(0, SHOWN)) {
    console.log(`  ${problem}`);
  }
}
if (results.some(({ problems }) => problems.length > 0)) {
  process.exitCode = 1;
}
