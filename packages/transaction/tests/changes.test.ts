import type { Feature, Geometry } from "geojson";
import { equalTo, hasId } from "@wfs-ts/filter";
import type { Field } from "@wfs-ts/schema";
import { describe, expect, it } from "vitest";

import { insertedIds, remove, replace, transactionXml, update } from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { short } from "./helpers/xml.js";

const FILTER = `<Filter><ResourceId rid="roads.1"/></Filter>`;
const property = (name: string, value: string) =>
  `<Property><ValueReference>${name}</ValueReference><Value>${value}</Value></Property>`;

describe("update", () => {
  it("writes each property with its new value, and then the filter", () => {
    expect(short(update("ex:roads", { "ex:lanes": 3, "ex:name": "A" }, hasId("roads.1")))).toBe(
      `<Update typeName="ex:roads">${property("ex:lanes", "3")}${property("ex:name", "A")}${FILTER}</Update>`,
    );
  });

  it("takes a value away with null, and leaves out what is undefined", () => {
    expect(short(update("ex:roads", { a: null, b: undefined }, hasId("roads.1")))).toBe(
      `<Update typeName="ex:roads"><Property><ValueReference>a</ValueReference></Property>${FILTER}</Update>`,
    );
  });

  it("writes a geometry", () => {
    const geometry = { type: "Point", coordinates: [4, 52] };
    const options = { srsName: "EPSG:3857" };
    expect(short(update("ex:roads", { geom: geometry }, hasId("roads.1"), options))).toMatch(
      /<Value><Point [^>]*srsName="EPSG:3857"[^>]*><pos>4 52<\/pos><\/Point><\/Value>/,
    );
  });

  it("goes by the fields, when they are given", () => {
    const fields: readonly Field[] = [
      { name: "built", type: "date", required: false, many: false, nillable: false },
    ];
    const built = new Date(Date.UTC(2026, 0, 2));
    expect(short(update("ex:roads", { "ex:built": built }, "all", { fields }))).toContain(
      property("ex:built", "2026-01-02"),
    );
    expect(() => update("ex:roads", { nope: 1 }, "all", { fields })).toThrow(/nope/);
    // GML gives a name to every feature.
    expect(short(update("ex:roads", { "ex:name": "A" }, "all", { fields }))).toContain(
      property("ex:name", "A"),
    );
  });

  it("changes all features only when that is said", () => {
    expect(short(update("ex:roads", { a: 1 }, "all"))).toBe(
      `<Update typeName="ex:roads">${property("a", "1")}</Update>`,
    );
    const unsafe = update as (...values: readonly unknown[]) => unknown;
    expect(() => unsafe("ex:roads", { a: 1 })).toThrow(TypeError);
  });

  it("refuses a change of nothing, and more than one value", () => {
    expect(() => update("ex:roads", {}, "all")).toThrow(RangeError);
    expect(() => update("ex:roads", { a: [1, 2] }, "all")).toThrow(/a\b/);
  });
});

describe("remove and replace", () => {
  it("removes the features of a filter", () => {
    expect(short(remove("ex:roads", hasId("roads.1"), { handle: "old" }))).toBe(
      `<Delete handle="old" typeName="ex:roads">${FILTER}</Delete>`,
    );
    const unsafe = remove as (...values: readonly unknown[]) => unknown;
    expect(() => unsafe("ex:roads")).toThrow(TypeError);
  });

  it("writes the new feature before the filter", () => {
    const road: Feature<Geometry | null> = {
      type: "Feature",
      id: "roads.1",
      geometry: null,
      properties: { a: 1 },
    };
    const options = { typeName: "ex:roads", namespace: "http://example.com/ex" };
    expect(short(replace(road, hasId("roads.1"), options))).toBe(
      `<Replace><ex:roads gml:id="roads.1"><ex:a>1</ex:a></ex:roads>${FILTER}</Replace>`,
    );
  });
});

describe("transactionXml", () => {
  it.each(ADAPTERS)("writes the actions in their order, with %s", (_, each) => {
    const actions = [
      remove("ex:roads", equalTo("ex:a", 1)),
      update("ex:roads", { "ex:a": 1 }, "all"),
      remove("ex:roads", hasId("roads.1")),
    ];
    const options = { version: "2.0.2", namespaces: { ex: "http://example.com/ex" } };
    const xml = transactionXml(actions, each, options);
    expect(xml).toMatch(/^<wfs:Transaction [^>]*version="2\.0\.2"/);
    expect(xml).toMatch(/^<wfs:Transaction [^>]*xmlns:ex="http:\/\/example\.com\/ex"/);
    expect(xml.match(/<wfs:(?:Delete|Update)\b/g)).toEqual([
      "<wfs:Delete",
      "<wfs:Update",
      "<wfs:Delete",
    ]);
  });

  it("refuses to write nothing", () => {
    expect(() => transactionXml([], adapter)).toThrow(RangeError);
  });
});

describe("insertedIds", () => {
  it("gives the identifiers of new features, of all or of one handle", () => {
    const response = {
      kind: "TransactionResponse",
      version: "2.0.0",
      TransactionSummary: {},
      InsertResults: {
        Feature: [
          { handle: "a", ResourceId: [{ rid: "r.1" }, { rid: "r.2" }] },
          { handle: "b", ResourceId: [{ rid: "r.3" }] },
        ],
      },
    } as const;
    expect(insertedIds(response)).toEqual(["r.1", "r.2", "r.3"]);
    expect(insertedIds(response, "b")).toEqual(["r.3"]);
    const { InsertResults: _, ...none } = response;
    expect(insertedIds(none)).toEqual([]);
  });
});
