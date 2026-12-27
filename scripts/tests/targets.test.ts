import { describe, expect, it } from "vitest";

import { selectTargets, TARGETS } from "../generate/targets.ts";

describe("selectTargets", () => {
  it("gives all targets when none is named", () => {
    expect(selectTargets([])).toBe(TARGETS);
  });

  it("gives the named targets", () => {
    expect(selectTargets(["wfs20"]).map(({ name }) => name)).toEqual(["wfs20"]);
  });

  it("rejects a name that no target has", () => {
    expect(() => selectTargets(["notam"])).toThrow(/Unknown target "notam": expected one of wfs20/);
  });
});
