/**
 * Asks public servers of four makers for their capabilities, and gives them to every library. Counts the
 * types that are read, and the values that are kept when capabilities are read and written again. Then
 * asks the servers how many features are in a box, have a number of at least some value, and touch a
 * polygon, with the request that each library makes, and with one that is written by hand. Prints what
 * is found, and writes `results/live.json`.
 *
 * The documents have no license, so they are never committed. The servers change, so the numbers do too:
 * only compare those of one run. Without a server, the others are still compared.
 *
 * `node live.mjs` downloads, and runs itself for each library: `node live.mjs <library>`.
 */
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { promisify } from "node:util";

import { DOMParser } from "@xmldom/xmldom";

import { DEGREES } from "./cases.mjs";
import { LOADERS } from "./tools.mjs";

/** The same servers and types as in `scripts/check-live/servers.ts`. The boxes are in degrees. */
const SERVERS = {
  "MapServer, demo": {
    url: "https://demo.mapserver.org/cgi-bin/wfs",
    query: {
      typeName: "ms:cities",
      geometry: "geom",
      box: [-80, 40, -70, 50],
      number: ["POPULATION", 100_000],
    },
  },
  "MapServer, PDOK": {
    url: "https://service.pdok.nl/cbs/gebiedsindelingen/2024/wfs/v1_0",
    query: {
      typeName: "gebiedsindelingen:arbeidsmarktregio_labelpoint",
      geometry: "geom",
      box: [4, 52, 5, 53],
      number: ["id", 10],
    },
  },
  "GeoServer, nowCOAST": {
    url: "https://nowcoast.noaa.gov/geoserver/ows",
    query: {
      typeName: "s100:s111_coverage",
      geometry: "wkb_geometry",
      box: [-81, 32, -79, 33],
      number: ["usage_band", 4],
    },
  },
  "ArcGIS, sample": {
    url: "https://sampleserver6.arcgisonline.com/arcgis/services/SampleWorldCities/MapServer/WFSServer",
    query: {
      typeName: "esri:Cities",
      geometry: "Shape",
      box: [-80, 40, -70, 50],
      number: ["POP", 1_000_000],
    },
  },
  "deegree, demo": { url: "https://demo.deegree.org/utah-workspace/services/wfs" },
  "MapServer, GeoMet": { url: "https://geo.weather.gc.ca/geomet" },
};
const ELEMENT = 1;
const TIMEOUT = 45_000;
/** Says what it is, and not who runs it. */
const HEADERS = { "user-agent": "wfs-check" };

const parse = (xml) => new DOMParser().parseFromString(xml, "text/xml").documentElement;
const meaningOf = (text) =>
  text !== "" && Number.isFinite(Number(text)) ? String(Number(text)) : text;

/** Every value in a document, as its path and meaning, with how often it is there. */
function valuesOf(xml) {
  const values = new Map();
  const add = (path, text) => {
    // A corner is a list of numbers.
    const key = `${path}=${text.trim().split(/\s+/).map(meaningOf).join(" ")}`;
    values.set(key, (values.get(key) ?? 0) + 1);
  };
  const visit = (element, parent) => {
    const path = `${parent}/${element.localName}`;
    for (const { name, prefix, localName, value } of Array.from(element.attributes)) {
      if (!name.startsWith("xmlns") && prefix !== "xsi") {
        add(`${path}/@${localName}`, value);
      }
    }
    const children = Array.from(element.childNodes).filter(({ nodeType }) => nodeType === ELEMENT);
    for (const child of children) {
      visit(child, path);
    }
    if (children.length === 0) {
      add(path, element.textContent);
    }
  };
  visit(parse(xml), "");
  return values;
}

function keptOf(original, written) {
  const actual = valuesOf(written);
  const lost = {};
  let total = 0;
  let kept = 0;
  for (const [key, times] of valuesOf(original)) {
    const found = Math.min(times, actual.get(key) ?? 0);
    total += times;
    kept += found;
    if (found < times) {
      const path = key.slice(0, key.indexOf("="));
      lost[path] = (lost[path] ?? 0) + times - found;
    }
  }
  return { total, kept, lost };
}

/** The box as a polygon. */
const polygonOf = ([west, south, east, north]) => ({
  type: "Polygon",
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ],
});

/** What every library is asked to make for a server. */
const wantedOf = ({ typeName, geometry, box, number: [property, value] }) => ({
  box: { typeName, bbox: box, srsName: DEGREES },
  number: { typeName, filter: { op: "atLeast", property, value } },
  polygon: {
    typeName,
    filter: {
      op: "spatial",
      relation: "Intersects",
      property: geometry,
      geometry: polygonOf(box),
      srsName: DEGREES,
    },
  },
});

/** The same, by hand. */
function byHand(url, { typeName, geometry, box, number: [property, value] }) {
  const [west, south, east, north] = box;
  const kvp = `SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=${typeName}`;
  const post = (filter) =>
    `<wfs:GetFeature xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" service="WFS" version="2.0.0"><wfs:Query NAMESPACE typeNames="${typeName}"><fes:Filter>${filter}</fes:Filter></wfs:Query></wfs:GetFeature>`;
  return {
    box: `${url}?${kvp}&BBOX=${south},${west},${north},${east},${DEGREES}`,
    number: post(
      `<fes:PropertyIsGreaterThanOrEqualTo><fes:ValueReference>${property}</fes:ValueReference><fes:Literal>${value}</fes:Literal></fes:PropertyIsGreaterThanOrEqualTo>`,
    ),
    polygon: post(
      `<fes:Intersects><fes:ValueReference>${geometry}</fes:ValueReference><gml:Polygon gml:id="g" srsName="${DEGREES}"><gml:exterior><gml:LinearRing><gml:posList>${south} ${west} ${south} ${east} ${north} ${east} ${north} ${west} ${south} ${west}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></fes:Intersects>`,
    ),
  };
}

/** The request for only the number of features, whatever format or page a library asks for. */
function onlyHits(request) {
  if (request.startsWith("http")) {
    const url = new URL(request);
    for (const name of Array.from(url.searchParams.keys())) {
      if (/^(?:resulttype|outputformat|count|startindex)$/i.test(name)) {
        url.searchParams.delete(name);
      }
    }
    url.searchParams.set("RESULTTYPE", "hits");
    return url.href;
  }
  return request
    .replace(/(<(?:\w+:)?GetFeature\b[^>]*?) (?:resultType|count|outputFormat)="[^"]*"/g, "$1")
    .replace(/<((?:\w+:)?)GetFeature\b/, '<$1GetFeature resultType="hits"');
}

/** How many features the server says there are. */
async function answerOf(url, request) {
  try {
    const response = await fetch(request.startsWith("http") ? request : url, {
      signal: AbortSignal.timeout(TIMEOUT),
      headers: { ...HEADERS, "content-type": "text/xml" },
      ...(!request.startsWith("http") && { method: "POST", body: request }),
    });
    const text = await response.text();
    return (
      /numberMatched="(\w+)"/.exec(text)?.[1] ??
      `status ${response.status}: ${text
        .replaceAll(/<[^>]*>|\s+/g, " ")
        .trim()
        .slice(0, 160)}`
    );
  } catch (error) {
    return `failed: ${error.message}`;
  }
}

/** What a library makes for one question, or why it does not. */
async function requestOf(tool, name, options) {
  const method = name === "box" ? "getFeatureUrl" : "getFeatureXml";
  if (tool[method] === undefined) {
    return undefined;
  }
  try {
    const request = await tool[method](options);
    return request && (request === "by hand" ? request : onlyHits(request));
  } catch (error) {
    const special = { Missing: undefined, ByHand: "by hand" };
    return error.name in special
      ? special[error.name]
      : `error: ${String(error.message).slice(0, 200)}`;
  }
}

/** Prints what one library does with all documents, as JSON. */
async function runOne(name) {
  const tool = await LOADERS[name]();
  const result = {};
  for (const { server, url, xml, count, query, namespaces } of JSON.parse(
    readFileSync("live/all.json", "utf8"),
  )) {
    const own = {};
    result[server] = own;
    try {
      if (tool.names !== undefined) {
        const names = await tool.names(xml);
        own.types = `${names.filter(Boolean).length} of ${count}`;
        own.provider = (await tool.capabilities(xml)).provider;
      }
      if (tool.rewrite !== undefined) {
        const { total, kept, lost } = keptOf(xml, tool.rewrite(xml));
        own.kept = `${kept} of ${total}`;
        own.lost = lost;
      }
    } catch (error) {
      own.error = String(error?.message ?? error).slice(0, 200);
    }
    if (query !== undefined) {
      own.requests = {};
      for (const [title, options] of Object.entries(wantedOf(query))) {
        const more = title === "box" ? { capabilities: xml, url, namespaces } : { namespaces };
        own.requests[title] = await requestOf(tool, title, { ...options, ...more });
      }
    }
  }
  return result;
}

async function download([server, { url, query }]) {
  try {
    const response = await fetch(
      `${url}?SERVICE=WFS&REQUEST=GetCapabilities&ACCEPTVERSIONS=2.0.0`,
      {
        signal: AbortSignal.timeout(TIMEOUT),
        headers: HEADERS,
      },
    );
    const xml = (await response.text()).replace(/^\uFEFF/, "");
    if (!response.ok || !xml.includes("FeatureTypeList")) {
      throw new Error(`status ${response.status}`);
    }
    const root = parse(xml);
    const types = Array.from(root.getElementsByTagNameNS("*", "FeatureType"));
    const prefix = query?.typeName.split(":")[0];
    const own = types
      .map((type) => Array.from(type.childNodes).find(({ localName }) => localName === "Name"))
      .find((name) => name?.textContent.trim() === query?.typeName);
    const namespace = own?.lookupNamespaceURI(prefix) ?? "http://example.com/unknown";
    return [{ server, url, xml, query, count: types.length, namespaces: { [prefix]: namespace } }];
  } catch (error) {
    console.log(`NO ANSWER of ${server}: ${error.message}`);
    return [];
  }
}

/** Asks for all requests to one server, one after the other, and every one only once. */
async function askAll({ server, url, query, namespaces }, result) {
  if (query === undefined) {
    return undefined;
  }
  const [[prefix, namespace]] = Object.entries(namespaces);
  const reference = Object.fromEntries(
    Object.entries(byHand(url, query)).map(([title, request]) => [
      title,
      onlyHits(request.replace("NAMESPACE", `xmlns:${prefix}="${namespace}"`)),
    ]),
  );
  const answers = new Map();
  const ask = async (request) => {
    if (!answers.has(request)) {
      answers.set(request, await answerOf(url, request));
    }
    return answers.get(request);
  };
  const wanted = {};
  for (const [title, request] of Object.entries(reference)) {
    wanted[title] = await ask(request);
  }
  for (const own of Object.values(result).map((servers) => servers[server])) {
    own.found = {};
    for (const [title, request] of Object.entries(own.requests)) {
      const isRequest = /^(?:http|<)/.test(request);
      const answer = isRequest ? await ask(request) : request;
      own.found[title] =
        isRequest && answer !== wanted[title] ? `${answer}, not ${wanted[title]}` : answer;
    }
  }
  return wanted;
}

async function runAll() {
  const documents = (await Promise.all(Object.entries(SERVERS).map(download))).flat();
  mkdirSync("live", { recursive: true });
  writeFileSync("live/all.json", JSON.stringify(documents));
  const run = promisify(execFile);
  const names = Object.keys(LOADERS);
  const outputs = await Promise.all(
    names.map(async (name) => {
      const options = { maxBuffer: 2 ** 26, timeout: 4 * TIMEOUT };
      return JSON.parse((await run(process.execPath, ["live.mjs", name], options)).stdout);
    }),
  );
  const result = Object.fromEntries(names.map((name, index) => [name, outputs[index]]));
  await Promise.all(
    documents.map(async (one) => {
      const wanted = await askAll(one, result);
      console.log(`by hand, ${one.server}: ${JSON.stringify(wanted)}`);
    }),
  );
  for (const [name, servers] of Object.entries(result)) {
    for (const [server, own] of Object.entries(servers)) {
      console.log(`${name}, ${server}: ${JSON.stringify(own, null, 1)}`);
      delete own.requests;
    }
  }
  writeFileSync("results/live.json", JSON.stringify(result));
}

const [, , only] = process.argv;
if (only === undefined) {
  await runAll();
} else {
  Object.assign(console, { log() {}, warn() {}, error() {} });
  const result = await runOne(only);
  process.stdout.write(JSON.stringify(result), () => process.exit(0));
}
