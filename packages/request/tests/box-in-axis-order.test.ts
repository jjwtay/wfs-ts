import { describe, expect, it } from "vitest";

import { boxInAxisOrder, UnknownAxisOrderError } from "../src/index.js";

describe("boxInAxisOrder", () => {
  it("has the first axis of the system first", () => {
    expect(boxInAxisOrder([3, 50, 7, 54], "urn:ogc:def:crs:EPSG::4326")).toEqual([50, 3, 54, 7]);
    expect(boxInAxisOrder([3, 50, 7, 54], "EPSG:3857")).toEqual([3, 50, 7, 54]);
    expect(boxInAxisOrder([3, 50, 7, 54], "other", "north-east")).toEqual([50, 3, 54, 7]);
    expect(() => boxInAxisOrder([3, 50, 7, 54], "other")).toThrow(UnknownAxisOrderError);
  });
});
