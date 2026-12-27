import { describe, expect, it } from "vitest";

import { and, equalTo, hasId, isNull, not, or } from "../src/index.js";
import { short } from "./helpers/xml.js";

const [A, B] = [isNull("a"), isNull("b")];
const [a, b] = [short(A), short(B)];

describe("the logic", () => {
  it("joins predicates, also of one kind and of joined ones", () => {
    expect(short(and(A, B))).toBe(`<And>${a}${b}</And>`);
    expect(short(or(and(A, B), equalTo("c", 1), A))).toBe(
      `<Or><And>${a}${b}</And>${short(equalTo("c", 1))}${a}</Or>`,
    );
    expect(short(not(A))).toBe(`<Not>${a}</Not>`);
    expect(short(not(or(A, B)))).toBe(`<Not><Or>${a}${b}</Or></Not>`);
  });

  it("gives a single predicate as it is, since WFS wants two at least", () => {
    expect(and(A)).toBe(A);
    expect(or(B)).toBe(B);
    expect(() => and()).toThrow(RangeError);
    expect(() => or()).toThrow(RangeError);
  });
});

describe("hasId", () => {
  const [one, two] = [`<ResourceId rid="r.1"/>`, `<ResourceId rid="r.2"/>`];

  it("finds features by their identifiers", () => {
    expect(short(hasId("r.1"))).toBe(one);
    expect(short(hasId("r.1", "r.2"))).toBe(one + two);
    expect(() => hasId()).toThrow(RangeError);
  });

  it("can be joined with others", () => {
    expect(short(and(A, hasId("r.1", "r.2")))).toBe(`<And>${a}<Or>${one}${two}</Or></And>`);
    expect(short(not(hasId("r.1")))).toBe(`<Not>${one}</Not>`);
    expect(short(not(hasId("r.1", "r.2")))).toBe(`<Not><Or>${one}${two}</Or></Not>`);
  });
});
