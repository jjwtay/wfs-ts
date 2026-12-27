import { describe, expect, it } from "vitest";

import {
  describeFeatureTypeUrl,
  describeStoredQueriesUrl,
  getCapabilitiesUrl,
  getPropertyValueUrl,
  listStoredQueriesUrl,
  storedQueryUrl,
} from "../src/index.js";
import { queryOf } from "./helpers/query.js";

const BASE = "http://example.com/wfs";
const common = { SERVICE: "WFS", VERSION: "2.0.0" };

describe("getCapabilitiesUrl", () => {
  it("names the version in the way of WFS 2.0, and in the older one that servers take too", () => {
    expect(queryOf(getCapabilitiesUrl(BASE))).toEqual({
      ...common,
      REQUEST: "GetCapabilities",
      ACCEPTVERSIONS: "2.0.0",
    });
  });

  it("can ask for some sections, or for news only", () => {
    const options = { sections: ["FeatureTypeList"], updateSequence: "7" };
    expect(queryOf(getCapabilitiesUrl(BASE, options))).toMatchObject({
      SECTIONS: "FeatureTypeList",
      UPDATESEQUENCE: "7",
    });
  });
});

describe("describeFeatureTypeUrl", () => {
  it("asks for the schema of some types, or of all", () => {
    expect(queryOf(describeFeatureTypeUrl(BASE))).toEqual({
      ...common,
      REQUEST: "DescribeFeatureType",
    });
    const options = { typeNames: ["ex:a", "ex:b"], outputFormat: "text/xml" };
    expect(queryOf(describeFeatureTypeUrl(BASE, options))).toMatchObject({
      TYPENAME: "ex:a,ex:b",
      OUTPUTFORMAT: "text/xml",
    });
  });
});

describe("getPropertyValueUrl", () => {
  it("asks for the values of one property", () => {
    const options = { typeName: "ex:roads", valueReference: "ex:name", count: 5 };
    expect(queryOf(getPropertyValueUrl(BASE, options))).toEqual({
      ...common,
      REQUEST: "GetPropertyValue",
      TYPENAMES: "ex:roads",
      VALUEREFERENCE: "ex:name",
      COUNT: "5",
    });
  });
});

describe("the stored queries", () => {
  it("can be listed and described", () => {
    expect(queryOf(listStoredQueriesUrl(BASE))).toEqual({
      ...common,
      REQUEST: "ListStoredQueries",
    });
    expect(queryOf(describeStoredQueriesUrl(BASE, { ids: ["a", "b"] }))).toEqual({
      ...common,
      REQUEST: "DescribeStoredQueries",
      STOREDQUERY_ID: "a,b",
    });
    expect(queryOf(describeStoredQueriesUrl(BASE))).not.toHaveProperty("STOREDQUERY_ID");
  });

  it("can be used, with their parameters", () => {
    const id = "urn:ogc:def:query:OGC-WFS::GetFeatureById";
    const url = storedQueryUrl(BASE, { id, parameters: { ID: "roads.1" }, count: 1 });
    expect(queryOf(url)).toEqual({
      ...common,
      REQUEST: "GetFeature",
      STOREDQUERY_ID: id,
      ID: "roads.1",
      COUNT: "1",
    });
  });

  it("reject a parameter that would replace one of the request", () => {
    expect(() => storedQueryUrl(BASE, { id: "a", parameters: { version: 1 } })).toThrow(RangeError);
  });
});
