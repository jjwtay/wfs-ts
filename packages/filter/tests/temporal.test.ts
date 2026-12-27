import { describe, expect, it } from "vitest";

import { temporal } from "../src/index.js";
import { short } from "./helpers/xml.js";

describe("temporal", () => {
  it("compares with a moment", () => {
    expect(short(temporal("After", "time", new Date(Date.UTC(2026, 0, 2))))).toMatch(
      /^<After><ValueReference>time<\/ValueReference><TimeInstant gml:id="[^"]+"><timePosition>2026-01-02T00:00:00\.000Z<\/timePosition><\/TimeInstant><\/After>$/,
    );
  });

  it("compares with a period, with times as they are written", () => {
    const period = { start: "2026-01-01", end: new Date(Date.UTC(2026, 0, 2)) };
    expect(short(temporal("During", "time", period))).toMatch(
      /^<During><ValueReference>time<\/ValueReference><TimePeriod gml:id="[^"]+"><beginPosition>2026-01-01<\/beginPosition><endPosition>2026-01-02T00:00:00\.000Z<\/endPosition><\/TimePeriod><\/During>$/,
    );
  });
});
