import { describe, expect, expectTypeOf, it } from "vitest";

import { getFeatureUrl, type GetFeatureOptions, UnknownAxisOrderError } from "../src/index.js";
import { queryOf } from "./helpers/query.js";

const BASE = "http://example.com/wfs";
const WGS84 = "urn:ogc:def:crs:EPSG::4326";
const query = (options: Partial<GetFeatureOptions> = {}) =>
  queryOf(getFeatureUrl(BASE, { typeName: "ex:roads", ...options }));

describe("getFeatureUrl", () => {
  it("asks for the features of a type", () => {
    expectTypeOf(getFeatureUrl).returns.toEqualTypeOf<string>();
    expect(query()).toEqual({
      SERVICE: "WFS",
      VERSION: "2.0.0",
      REQUEST: "GetFeature",
      TYPENAMES: "ex:roads",
    });
  });

  it("has all that can be asked for", () => {
    const options = {
      version: "2.0.2",
      srsName: WGS84,
      propertyNames: ["name", "ex:geom"],
      sortBy: ["name", { property: "length", descending: true }],
      count: 10,
      startIndex: 20,
      outputFormat: "application/gml+xml; version=3.2",
    } as const;
    expect(query(options)).toMatchObject({
      VERSION: "2.0.2",
      SRSNAME: WGS84,
      PROPERTYNAME: "name,ex:geom",
      SORTBY: "name ASC,length DESC",
      COUNT: "10",
      STARTINDEX: "20",
      OUTPUTFORMAT: "application/gml+xml; version=3.2",
    });
  });

  it("can ask for none, and from the first", () => {
    expect(query({ count: 0, startIndex: 0 })).toMatchObject({ COUNT: "0", STARTINDEX: "0" });
  });

  it("asks only for the number of features", () => {
    expect(query({ hitsOnly: true })).toMatchObject({ RESULTTYPE: "hits" });
    expect(query({ hitsOnly: false })).not.toHaveProperty("RESULTTYPE");
  });

  it.each([
    [WGS84, `50,3,54,7,${WGS84}`],
    ["urn:ogc:def:crs:OGC:1.3:CRS84", "3,50,7,54,urn:ogc:def:crs:OGC:1.3:CRS84"],
    ["EPSG:28992", "3,50,7,54,EPSG:28992"],
  ])("writes the box in the order of the axes of %s, and names it", (srsName, BBOX) => {
    expect(query({ srsName, bbox: [3, 50, 7, 54] })).toMatchObject({ SRSNAME: srsName, BBOX });
  });

  it("takes the box as degrees when no system is named, and says so", () => {
    expect(query({ bbox: [3, 50, 7, 54] })).toMatchObject({ BBOX: `50,3,54,7,${WGS84}` });
    expect(query({ bbox: [3, 50, 7, 54] })).not.toHaveProperty("SRSNAME");
  });

  it("can have the box in another system than the features", () => {
    const options = { srsName: "EPSG:28992", bbox: [3, 50, 7, 54], bboxSrsName: WGS84 } as const;
    expect(query(options)).toMatchObject({ SRSNAME: "EPSG:28992", BBOX: `50,3,54,7,${WGS84}` });
  });

  it("never guesses the order of the axes", () => {
    const options = { srsName: "EPSG:99999", bbox: [3, 50, 7, 54] } as const;
    expect(() => query(options)).toThrow(UnknownAxisOrderError);
    expect(() => query(options)).toThrow(`"EPSG:99999" is not known: pass it as axisOrder`);
    expect(query({ ...options, axisOrder: "north-east" })).toMatchObject({
      BBOX: "50,3,54,7,EPSG:99999",
    });
  });

  it("takes a filter as XML, or identifiers", () => {
    const filter = `<Filter xmlns="http://www.opengis.net/fes/2.0"/>`;
    expect(query({ filter })).toMatchObject({ FILTER: filter });
    expect(query({ resourceIds: ["roads.1", "roads.2"] })).toMatchObject({
      RESOURCEID: "roads.1,roads.2",
    });
  });

  it("names the namespaces of prefixes", () => {
    const namespaces = { ex: "http://example.com/a,b", other: "http://example.com/c" };
    const url = getFeatureUrl(BASE, { typeName: "ex:roads", namespaces });
    expect(queryOf(url)["NAMESPACES"]).toBe(
      "xmlns(ex,http://example.com/a,b),xmlns(other,http://example.com/c)",
    );
  });

  it("keeps what the URL has, and lets own parameters go before those of the request", () => {
    const url = getFeatureUrl("http://example.com/wfs?map=a%2Fb&service=WMS&", {
      typeName: "ex:roads",
      count: 5,
      params: { Count: 6, CQL_FILTER: "a = 'b'" },
    });
    expect(url).toBe(
      "http://example.com/wfs?map=a%2Fb&SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ex%3Aroads&Count=6&CQL_FILTER=a%20%3D%20'b'",
    );
  });

  it.each<[string, Partial<GetFeatureOptions>, string]>([
    ["a box whose west is not less than its east", { bbox: [7, 50, 3, 54] }, "bbox has to be"],
    ["a box that is not finite", { bbox: [3, 50, 7, Infinity] }, "bbox has to be"],
    ["a negative count", { count: -1 }, "count has to be"],
    ["a count that is no number", { count: Number.NaN }, "count has to be"],
    ["a start that is not whole", { startIndex: 1.5 }, "startIndex has to be"],
    ["no properties", { propertyNames: [] }, "propertyNames has to have"],
    [
      "a box and a filter, which the standard does not allow together",
      { bbox: [3, 50, 7, 54], filter: "<Filter/>" },
      "only one of bbox, filter and resourceIds",
    ],
  ])("rejects %s", (_, options, message) => {
    expect(() => query(options)).toThrow(RangeError);
    expect(() => query(options)).toThrow(message);
  });
});
