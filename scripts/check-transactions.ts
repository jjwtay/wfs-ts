/**
 * Starts a GeoServer in a container, makes changes with `@wfs-ts/transaction`, and fails when its features
 * are not what they should be then. It also fails when a known mistake of GeoServer is gone, since the
 * documentation warns about it.
 *
 * It needs Docker, and is not a part of `npm run check`. Run it with `npm run check:transactions`, which
 * builds the packages first.
 */
import { isDeepStrictEqual } from "node:util";
import process from "node:process";

import { toGeoJson } from "@gml-ts/geojson";
import { parseGml } from "@gml-ts/parser";
import { equalTo, hasId, inBox, spatial, withinDistance } from "@wfs-ts/filter";
import { ServerExceptionError, parseTransactionResponse } from "@wfs-ts/parser";
import { describeFeatureTypeUrl, getFeatureUrl } from "@wfs-ts/request";
import { type Field, parseFeatureTypes } from "@wfs-ts/schema";
import {
  type Action,
  insert,
  insertedIds,
  remove,
  replace,
  transactionXml,
  update,
} from "@wfs-ts/transaction";
import { saxAdapter } from "@xmlez/adapter-sax";
import type { Feature, Geometry, Position } from "geojson";

import { type GeoServer, NAMESPACE, withGeoServer } from "./check-transactions/geoserver.ts";

const WGS84 = "urn:ogc:def:crs:EPSG::4326";
const RD = "urn:ogc:def:crs:EPSG::28992";
/** How much a coordinate in degrees can differ after a server has converted it. */
const TOLERANCE = 1e-6;

const problems: string[] = [];
let checked = 0;

function expectSame(what: string, found: unknown, wanted: unknown): void {
  checked += 1;
  if (!isDeepStrictEqual(found, wanted)) {
    problems.push(`${what}: ${JSON.stringify(found)} is not ${JSON.stringify(wanted)}`);
  }
}

const feature = (
  geometry: Geometry | null,
  properties: Feature["properties"],
): Feature<Geometry | null> => ({ type: "Feature", geometry, properties });
const point = (...coordinates: Position): Geometry => ({ type: "Point", coordinates });
const isNear = (found: Position, wanted: Position): boolean =>
  found.length === wanted.length &&
  found.every((value, i) => Math.abs(value - (wanted[i] ?? 0)) < TOLERANCE);

/** A layer of the server, which is empty at first. */
async function openLayer({ url, get, post }: GeoServer, name: string) {
  const typeName = `ex:${name}`;
  const schema = await get(describeFeatureTypeUrl(url, { typeNames: [typeName] }));
  const fields: readonly Field[] =
    parseFeatureTypes(schema, saxAdapter).featureTypes[0]?.fields ?? [];
  const change = async (...actions: readonly Action[]) => {
    const body = transactionXml(actions, saxAdapter, { namespaces: { ex: NAMESPACE } });
    return parseTransactionResponse(await post(body), saxAdapter);
  };
  const read = async (): Promise<readonly Feature<Geometry | null>[]> => {
    const xml = await get(getFeatureUrl(url, { typeName, srsName: WGS84 }));
    return toGeoJson(parseGml(xml, saxAdapter)).features;
  };
  return {
    typeName,
    options: { typeName, namespace: NAMESPACE, fields },
    change,
    read,
    /** The values of the property `key` of all features. */
    values: async (key: string) => (await read()).map(({ properties }) => properties?.[key]),
    clear: async () => {
      const ids = (await read()).map(({ id }) => String(id));
      return ids.length > 0 && change(remove(typeName, hasId(...ids)));
    },
  };
}

/** `values` as they are read from GML, which has only texts. */
const asTexts = (values: object): object =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, String(value)]));

type Layer = Awaited<ReturnType<typeof openLayer>>;

const VALUES = {
  name: "N",
  description: "D",
  title: "A & <B> é",
  lanes: 2,
  width: 1.5,
  closed: true,
};

async function checkValues({ typeName, options, change, read, clear }: Layer): Promise<void> {
  const times = {
    built: new Date(Date.UTC(2026, 0, 2)),
    changed: new Date(Date.UTC(2026, 0, 2, 3, 4, 5, 678)),
  };
  const [id = ""] = insertedIds(
    await change(insert(feature(point(4, 52), { ...VALUES, ...times }), options)),
  );
  const only = async () => {
    const [found] = await read();
    const { "@type": _, built, changed, ...values } = found?.properties ?? {};
    const texts = [built, changed].map((value) => value && String(value).replace(/Z$/, ""));
    return { id: found?.id, geometry: found?.geometry ?? null, values, texts };
  };
  const inserted = {
    id,
    geometry: point(4, 52),
    values: asTexts(VALUES),
    texts: ["2026-01-02", "2026-01-02T03:04:05.678"],
  };
  expectSame("insert", await only(), inserted);

  await change(
    update(typeName, { "ex:lanes": 3, "ex:geom": point(5, 53), "ex:name": "M" }, hasId(id), {
      fields: options.fields,
    }),
  );
  const values = { ...VALUES, lanes: 3, name: "M" };
  const { lanes: _, ...rest } = values;
  expectSame("update", await only(), {
    ...inserted,
    geometry: point(5, 53),
    values: asTexts(values),
  });

  await change(update(typeName, { "ex:geom": null, "ex:lanes": null }, hasId(id)));
  expectSame("update with null", await only(), {
    ...inserted,
    geometry: null,
    values: asTexts(rest),
  });

  await change(replace(feature(null, { title: "new" }), hasId(id), options));
  const replaced = { id, geometry: null, values: { title: "new" }, texts: [undefined, undefined] };
  expectSame("replace", await only(), replaced);
  await clear();
  expectSame("remove", await read(), []);
}

/** Geometries that are written in degrees, and in the system of the layer. */
async function checkGeometries(layers: Readonly<Record<string, Layer>>): Promise<void> {
  const line: Geometry = {
    type: "LineString",
    coordinates: [
      [4, 52],
      [5, 53],
    ],
  };
  const ring = [
    [4, 52],
    [6, 52],
    [6, 54],
    [4, 52],
  ];
  const { roads, areas, local } = layers;
  await roads?.change(insert(feature(line, {}), roads.options));
  expectSame("line", (await roads?.read())?.[0]?.geometry, line);
  await areas?.change(insert(feature({ type: "Polygon", coordinates: [ring] }, {}), areas.options));
  expectSame("polygon", (await areas?.read())?.[0]?.geometry, {
    type: "MultiPolygon",
    coordinates: [[ring]],
  });
  await local?.change(
    insert(feature(point(4, 52), {}), local.options),
    insert(feature(point(155_000, 463_000), {}), { ...local.options, srsName: RD }),
  );
  const found = (await local?.read()) ?? [];
  const places = found.map(
    ({ geometry }) => (geometry?.type === "Point" && geometry.coordinates) || [],
  );
  expectSame("degrees in another system", isNear(places[0] ?? [], [4, 52]), true);
  // The middle of that system is a church tower in Amersfoort.
  const isTower = isNear(
    (places[1] ?? []).map((value) => Math.round(value * 100) / 100),
    [5.39, 52.16],
  );
  expectSame("the system of the layer", isTower, true);
  await local?.clear();
}

async function checkFilters({ typeName, options, change, values, clear }: Layer): Promise<void> {
  const places = [feature(point(4, 52), { title: "in" }), feature(point(6, 53), { title: "out" })];
  await change(insert(places, options));
  const box: Geometry = {
    type: "Polygon",
    coordinates: [
      [
        [3, 51],
        [5, 51],
        [5, 52.5],
        [3, 52.5],
        [3, 51],
      ],
    ],
  };
  await change(update(typeName, { "ex:lanes": 1 }, spatial("Within", "ex:geom", box)));
  expectSame(`${typeName}: update by a polygon`, await values("lanes"), ["1", undefined]);
  await change(remove(typeName, inBox([3, 51, 5, 52.5], { property: "ex:geom" })));
  expectSame(`${typeName}: remove by a box`, await values("title"), ["out"]);
  await change(update(typeName, { "ex:title": "all" }, "all"));
  await change(remove(typeName, equalTo("ex:title", "all")));
  expectSame(`${typeName}: remove by a value`, await values("title"), []);
  await clear();
}

async function checkSeveral({ typeName, options, change, values, clear }: Layer): Promise<void> {
  const answer = await change(
    insert([feature(point(4, 52), { title: "a" }), feature(null, { title: "" })], options),
    insert(feature(null, { title: "c" }), options),
    update(typeName, { "ex:title": "b" }, equalTo("ex:title", "c")),
    remove(typeName, equalTo("ex:title", "a")),
  );
  expectSame("identifiers", new Set(insertedIds(answer)).size, 3);
  expectSame("several changes", await values("title"), ["", "b"]);
  const refused = await change(
    insert(feature(null, { title: "half" }), options),
    update(typeName, { "ex:nope": 1 }, "all"),
  ).catch((error: unknown) => error);
  expectSame("a refusal is thrown", refused instanceof ServerExceptionError, true);
  expectSame("a refused request changes nothing", await values("title"), ["", "b"]);
  await clear();
}

/** What GeoServer does wrong. The documentation warns about each. */
async function checkMistakes({ typeName, options, change, read, values, clear }: Layer) {
  const answer = await change(
    insert(feature(point(4, 52), { title: "a" }), { ...options, handle: "one" }),
    insert(feature(point(4.5, 52), { title: "b" }), { ...options, handle: "two" }),
  );
  expectSame("known: the handle of the first insert", insertedIds(answer, "one").length, 2);
  // They are 34 km apart.
  await change(update(typeName, { "ex:lanes": 1 }, withinDistance("ex:geom", point(4, 52), 1)));
  expectSame("known: a distance in degrees", await values("lanes"), ["1", "1"]);
  const boxed = await change(update(typeName, { "ex:lanes": 2 }, inBox([3, 51, 5, 53]))).catch(
    (error: unknown) => error,
  );
  expectSame("known: a box without a property", boxed instanceof ServerExceptionError, true);
  const box = inBox([3, 51, 5, 53], { property: "ex:geom" });
  await change(insert(feature(null, { title: "nowhere" }), options));
  const failed = await change(remove(typeName, box)).catch((error: unknown) => error);
  expectSame("known: a box and no geometry", failed instanceof ServerExceptionError, true);
  await change(remove(typeName, equalTo("ex:title", "nowhere")));
  await change(update(typeName, { "ex:title": "" }, "all"));
  expectSame("known: an update to an empty text", await values("title"), ["{}", "{}"]);
  const [id = ""] = insertedIds(answer);
  await change(replace(feature(point(4, 52), {}), hasId(id), options));
  const replaced = (await read()).find((each) => each.id === id);
  expectSame("known: the axes in a replace", replaced?.geometry, point(52, 4));
  await clear();
}

await withGeoServer(async (server) => {
  const [places, roads, areas, local] = await Promise.all([
    openLayer(server, "places"),
    openLayer(server, "roads"),
    openLayer(server, "areas"),
    openLayer(server, "local"),
  ]);
  await checkValues(places);
  await checkGeometries({ roads, areas, local });
  await checkFilters(places);
  await checkFilters(local);
  await checkSeveral(places);
  await checkMistakes(places);
});

for (const problem of problems) {
  console.error(problem);
}
console.log(`${checked - problems.length} of ${checked} are as they should be`);
process.exitCode = problems.length === 0 ? 0 : 1;
