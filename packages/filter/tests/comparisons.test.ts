import { describe, expect, it } from "vitest";

import {
  atLeast,
  atMost,
  between,
  call,
  equalTo,
  filterXml,
  greaterThan,
  isNil,
  isNull,
  lessThan,
  like,
  likeText,
  notEqualTo,
  property,
} from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { short } from "./helpers/xml.js";

const operands = (value: string) =>
  `<ValueReference>ex:a</ValueReference><Literal>${value}</Literal>`;

describe("filterXml", () => {
  it.each(ADAPTERS)("writes a filter of FES 2.0, with %s", (_, each) => {
    expect(filterXml(equalTo("name", "A & B"), each)).toMatch(
      /^<fes:Filter [^>]*xmlns:fes="http:\/\/www\.opengis\.net\/fes\/2\.0"[^>]*><fes:PropertyIsEqualTo><fes:ValueReference>name<\/fes:ValueReference><fes:Literal>A &amp; B<\/fes:Literal><\/fes:PropertyIsEqualTo><\/fes:Filter>$/,
    );
  });

  it("declares no namespace that it does not use, to keep a URL short", () => {
    expect(filterXml(equalTo("name", "A"), adapter).match(/xmlns/g)).toHaveLength(1);
    const typed = { kind: "Literal", type: "xs:int", content: [{ "#text": "1" }] } as const;
    const options = { namespaces: { xs: "http://www.w3.org/2001/XMLSchema" } };
    expect(filterXml(equalTo("name", typed), adapter, options)).toContain("xmlns:xs=");
  });

  it("declares the prefixes of names", () => {
    const options = { namespaces: { ex: "http://example.com/ex" } };
    expect(filterXml(isNull("ex:a"), adapter, options)).toMatch(
      /^<fes:Filter [^>]*xmlns:ex="http:\/\/example\.com\/ex"/,
    );
    expect(() =>
      filterXml(isNull("a"), adapter, { namespaces: { fes: "http://example.com/" } }),
    ).toThrow(RangeError);
  });
});

describe("the comparisons", () => {
  it.each([
    ["PropertyIsEqualTo", equalTo],
    ["PropertyIsNotEqualTo", notEqualTo],
    ["PropertyIsLessThan", lessThan],
    ["PropertyIsLessThanOrEqualTo", atMost],
    ["PropertyIsGreaterThan", greaterThan],
    ["PropertyIsGreaterThanOrEqualTo", atLeast],
  ])("make %s", (name, make) => {
    expect(short(make("ex:a", 5))).toBe(`<${name}>${operands("5")}</${name}>`);
  });

  it("write each kind of value", () => {
    expect(short(equalTo("ex:a", true))).toContain(operands("true"));
    expect(short(equalTo("ex:a", ""))).toContain("<Literal");
    expect(short(equalTo("ex:a", new Date(Date.UTC(2026, 0, 2))))).toContain(
      operands("2026-01-02T00:00:00.000Z"),
    );
    expect(() => equalTo("ex:a", Number.NaN)).toThrow(RangeError);
  });

  it("can ignore the case", () => {
    expect(short(equalTo("ex:a", "x", { matchCase: false }))).toContain(
      `<PropertyIsEqualTo matchCase="false">`,
    );
  });

  it("make a range, and tell what has no value", () => {
    expect(short(between("ex:a", 1, 2))).toBe(
      "<PropertyIsBetween><ValueReference>ex:a</ValueReference><LowerBoundary><Literal>1</Literal></LowerBoundary><UpperBoundary><Literal>2</Literal></UpperBoundary></PropertyIsBetween>",
    );
    expect(short(isNull("a"))).toBe(
      "<PropertyIsNull><ValueReference>a</ValueReference></PropertyIsNull>",
    );
    expect(short(isNil("a"))).toBe(
      "<PropertyIsNil><ValueReference>a</ValueReference></PropertyIsNil>",
    );
  });

  it("compare two properties, or what a function gives", () => {
    expect(short(lessThan("a", property("b")))).toBe(
      "<PropertyIsLessThan><ValueReference>a</ValueReference><ValueReference>b</ValueReference></PropertyIsLessThan>",
    );
    expect(short(greaterThan(call("area", property("geom")), 5))).toBe(
      `<PropertyIsGreaterThan><Function name="area"><ValueReference>geom</ValueReference></Function><Literal>5</Literal></PropertyIsGreaterThan>`,
    );
    expect(short(call("isLarge", property("a"), "x"))).toBe(
      `<Function name="isLarge"><ValueReference>a</ValueReference><Literal>x</Literal></Function>`,
    );
  });
});

describe("like", () => {
  it("has * for any text and ? for one character", () => {
    expect(short(like("name", "A*"))).toBe(
      `<PropertyIsLike wildCard="*" singleChar="?" escapeChar="\\"><ValueReference>name</ValueReference><Literal>A*</Literal></PropertyIsLike>`,
    );
    expect(short(like("name", "A*", { matchCase: false }))).toContain(`matchCase="false"`);
  });

  it("takes text of a user as it is, with likeText", () => {
    expect(likeText("50% *a?\\")).toBe("50% \\*a\\?\\\\");
  });
});
