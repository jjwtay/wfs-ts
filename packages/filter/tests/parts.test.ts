import { getTagName } from "@xmlez/adapter";
import { describe, expect, it } from "vitest";

import { filterOf, finishedAdapter, geometryElement, hasId, isNull } from "../src/index.js";
import { adapter } from "./helpers/adapters.js";

describe("the parts for other requests", () => {
  it("are the filter, the geometry and the adapter", () => {
    expect(filterOf(hasId("a", "b"))).toEqual({
      kind: "Filter",
      ResourceId: [
        { kind: "ResourceId", rid: "a" },
        { kind: "ResourceId", rid: "b" },
      ],
    });
    expect(filterOf(isNull("a"))).toMatchObject({ comparisonOps: { kind: "PropertyIsNull" } });
    const point = geometryElement({ type: "Point", coordinates: [4, 52] });
    expect(getTagName(point)).toBe("gml:Point");
    const xml = finishedAdapter(adapter, { ex: "urn:ex" }).serialize([point]);
    expect(xml).toContain(`xmlns:ex="urn:ex"`);
  });
});
