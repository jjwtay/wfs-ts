import { describe, expect, it } from "vitest";

import { getFeatureXml, isNull } from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";

const plain = (xml: string) =>
  xml.replaceAll(/ xmlns(?::\w+)?="[^"]*"/g, "").replaceAll(/(<\/?)(?:fes|wfs):/g, "$1");

describe("getFeatureXml", () => {
  it.each(ADAPTERS)("asks for the features of a type, with %s", (_, each) => {
    const xml = getFeatureXml({ typeName: "ex:roads" }, each);
    expect(xml).toMatch(/^<wfs:GetFeature [^>]*xmlns:wfs="http:\/\/www\.opengis\.net\/wfs\/2\.0"/);
    expect(plain(xml)).toBe(
      `<GetFeature service="WFS" version="2.0.0"><Query typeNames="ex:roads"/></GetFeature>`,
    );
  });

  it("has all that the URL can have", () => {
    const options = {
      version: "2.0.2",
      typeName: "ex:roads",
      srsName: "EPSG:3857",
      propertyNames: ["a", "b"],
      filter: isNull("a"),
      sortBy: ["a", { property: "b", descending: true }],
      count: 5,
      startIndex: 0,
      hitsOnly: true,
      outputFormat: "application/json",
      namespaces: { ex: "http://example.com/ex" },
    } as const;
    const xml = getFeatureXml(options, adapter);
    expect(xml).toMatch(/^<wfs:GetFeature [^>]*xmlns:ex="http:\/\/example\.com\/ex"/);
    const [, attributes = "", content] =
      /^<GetFeature ([^>]*)>(.*)<\/GetFeature>$/.exec(plain(xml)) ?? [];
    expect(attributes.split(" ").toSorted()).toEqual([
      `count="5"`,
      `outputFormat="application/json"`,
      `resultType="hits"`,
      `service="WFS"`,
      `startIndex="0"`,
      `version="2.0.2"`,
    ]);
    expect(content).toBe(
      `<Query typeNames="ex:roads" srsName="EPSG:3857"><PropertyName>a</PropertyName><PropertyName>b</PropertyName><Filter><PropertyIsNull><ValueReference>a</ValueReference></PropertyIsNull></Filter><SortBy><SortProperty><ValueReference>a</ValueReference><SortOrder>ASC</SortOrder></SortProperty><SortProperty><ValueReference>b</ValueReference><SortOrder>DESC</SortOrder></SortProperty></SortBy></Query>`,
    );
  });

  it.each([
    [{ count: -1 }, "count"],
    [{ startIndex: 0.5 }, "startIndex"],
    [{ propertyNames: [] }, "propertyNames"],
    [{ sortBy: [] }, "sortBy"],
  ])("rejects %j", (options, name) => {
    expect(() => getFeatureXml({ typeName: "a", ...options }, adapter)).toThrow(RangeError);
    expect(() => getFeatureXml({ typeName: "a", ...options }, adapter)).toThrow(name);
  });
});
