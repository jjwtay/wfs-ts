import type { Feature, Geometry } from "geojson";
import { UnknownAxisOrderError } from "@wfs-ts/request";
import type { Field } from "@wfs-ts/schema";
import { describe, expect, it } from "vitest";

import { insert, transactionXml } from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { short } from "./helpers/xml.js";

const EX = "http://example.com/ex";
const TYPE = { typeName: "ex:roads", namespace: EX, geometryName: "geom" };
const feature = (
  properties: Feature["properties"],
  rest: Partial<Feature<Geometry | null>> = {},
): Feature<Geometry | null> => ({
  type: "Feature",
  geometry: null,
  properties,
  ...rest,
});
const field = (name: string, type: Field["type"], rest: object = {}): Field =>
  ({ name, namespace: EX, type, required: false, many: false, nillable: false, ...rest }) as Field;
const POINT = { type: "Point", coordinates: [4, 52] } as const;

/** What is in the feature that is written for `properties`. */
function content(properties: Feature["properties"], options: object = {}): string {
  const xml = short(insert(feature(properties), { ...TYPE, ...options }));
  return /<ex:roads [^>]*?(?:\/>|>(.*)<\/ex:roads>)/s.exec(xml)?.[1] ?? "";
}

describe("insert", () => {
  it.each(ADAPTERS)("writes a feature with its properties and geometry, with %s", (_, each) => {
    const road = feature(
      { name: "A & B", lanes: 2 },
      { id: "r1", geometry: { ...POINT, coordinates: [4, 52] } },
    );
    const xml = transactionXml([insert(road, TYPE)], each);
    expect(xml).toMatch(
      /^<wfs:Transaction [^>]*service="WFS" version="2\.0\.0"[^>]*><wfs:Insert><ex:roads [^>]*gml:id="r1"[^>]*><ex:name>A &amp; B<\/ex:name><ex:lanes>2<\/ex:lanes><ex:geom><gml:Point [^>]*srsName="urn:ogc:def:crs:EPSG::4326"[^>]*><gml:pos>52 4<\/gml:pos><\/gml:Point><\/ex:geom><\/ex:roads><\/wfs:Insert><\/wfs:Transaction>$/,
    );
    expect(xml).toMatch(/<ex:roads [^>]*xmlns:ex="http:\/\/example\.com\/ex"/);
  });

  it("writes several features, each with an identifier of its own", () => {
    const xml = short(
      insert([feature({}), feature({}, { id: 12 }), feature({}, { id: "a b" })], TYPE),
    );
    const ids = [...xml.matchAll(/gml:id="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) {
      expect(id).toMatch(/^[A-Za-z_][\w.-]*$/);
    }
    expect(() => insert([], TYPE)).toThrow(RangeError);
  });

  it("writes a type without a prefix in its namespace", () => {
    const xml = transactionXml(
      [insert(feature({ a: 1 }), { typeName: "roads", namespace: EX })],
      adapter,
    );
    expect(xml).toMatch(/<roads [^>]*xmlns="http:\/\/example\.com\/ex"[^>]*><a>1<\/a><\/roads>/);
  });

  it("writes each kind of value", () => {
    expect(content({ a: true, b: 1.5, c: "", d: new Date(Date.UTC(2026, 0, 2)) })).toMatch(
      /^<ex:a>true<\/ex:a><ex:b>1\.5<\/ex:b><ex:c ?(?:\/>|><\/ex:c>)<ex:d>2026-01-02T00:00:00\.000Z<\/ex:d>$/,
    );
    expect(content({ a: [1, 2] })).toBe("<ex:a>1</ex:a><ex:a>2</ex:a>");
    expect(content({ a: POINT })).toMatch(/^<ex:a><Point .*<\/ex:a>$/);
  });

  it("leaves out what has no value, and what gml-ts adds", () => {
    expect(content({ a: null, b: undefined, "@type": "ex:roads", c: 1 })).toBe("<ex:c>1</ex:c>");
    expect(short(insert(feature(null), TYPE))).toMatch(/^<Insert><ex:roads [^>]*\/><\/Insert>$/);
  });

  it("refuses what it cannot write", () => {
    expect(() => insert(feature({ a: { b: 1 } }), TYPE)).toThrow(/a\b/);
    expect(() => insert(feature({ "a b": 1 }), TYPE)).toThrow(RangeError);
    expect(() => insert(feature({ a: Number.NaN }), TYPE)).toThrow(RangeError);
    const { geometryName: _, ...unnamed } = TYPE;
    const located = feature({}, { geometry: { type: "Point", coordinates: [4, 52] } });
    expect(() => insert(located, unnamed)).toThrow(/geometryName/);
    expect(() => insert(located, { ...TYPE, srsName: "EPSG:99999" })).toThrow(
      UnknownAxisOrderError,
    );
  });

  it("can have a handle, by which the answer tells what was inserted", () => {
    expect(short(insert(feature({}), { ...TYPE, handle: "new" }))).toMatch(
      /^<Insert handle="new">/,
    );
  });
});

describe("insert, with the fields of the schema", () => {
  const fields = [
    field("geom", "geometry", { geometryType: "MultiPolygon" }),
    field("name", "string"),
    field("built", "date"),
    field("closed", "string", { required: true, nillable: true }),
  ];

  it("writes the properties in their order, and finds that of the geometry", () => {
    const geometry = {
      type: "Polygon" as const,
      coordinates: [
        [
          [4, 52],
          [5, 52],
          [5, 53],
          [4, 52],
        ],
      ],
    };
    const { geometryName: _, ...unnamed } = TYPE;
    const xml = short(
      insert(feature({ closed: "x", name: "A" }, { geometry }), { ...unnamed, fields }),
    );
    // A single geometry is one of several where the schema wants these.
    expect(xml).toMatch(/<ex:geom><MultiSurface .*<\/ex:geom><ex:name>A<\/ex:name><ex:closed>/);
  });

  it("writes a date as one, and says so when a required value is not there", () => {
    expect(content({ built: new Date(Date.UTC(2026, 0, 2)), closed: null }, { fields })).toBe(
      `<ex:built>2026-01-02</ex:built><ex:closed xsi:nil="true"/>`,
    );
  });

  it("writes a name and a description, which GML gives to every feature, though they are not fields", () => {
    expect(content({ closed: "x", name: "A", description: "B" }, { fields: fields.slice(3) })).toBe(
      "<description>B</description><name>A</name><ex:closed>x</ex:closed>",
    );
    // A schema can have one of its own.
    expect(content({ name: "A" }, { fields: fields.slice(1, 2) })).toBe("<ex:name>A</ex:name>");
  });

  it("refuses a property that the type does not have", () => {
    expect(() => insert(feature({ nope: 1 }), { ...TYPE, fields })).toThrow(/nope/);
  });

  it("writes names of other namespaces, and of none", () => {
    const { namespace: _, ...bare } = field("bare", "string");
    const others = [bare, field("other", "string", { namespace: "urn:other" })];
    const make = (typeName: string) =>
      transactionXml(
        [insert(feature({ bare: 1, other: 2 }), { typeName, namespace: EX, fields: others })],
        adapter,
      );
    expect(make("ex:roads")).toMatch(/<bare>1<\/bare><(\w+):other xmlns:\1="urn:other">2</);
    expect(make("roads")).toMatch(/<bare xmlns="">1<\/bare>/);
  });
});
