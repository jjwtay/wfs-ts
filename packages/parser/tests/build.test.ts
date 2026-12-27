import type { Filter, GetFeature } from "@wfs-ts/wfs20";
import { describe, expect, it } from "vitest";

import { buildFilter, buildGetFeature } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";

const FILTER: Filter = { kind: "Filter", ResourceId: [{ rid: "roads.1" }] };
const REQUEST: GetFeature = {
  kind: "GetFeature",
  service: "WFS",
  version: "2.0.0",
  AbstractQueryExpression: [{ kind: "Query", typeNames: ["ex:roads"], Filter: FILTER }],
};

describe("buildFilter and buildGetFeature", () => {
  it.each(ADAPTERS)("write what the types have, with %s", (_, each) => {
    expect(buildFilter(FILTER, each)).toMatch(/^<fes:Filter .*<fes:ResourceId rid="roads\.1"\/>/);
    expect(buildGetFeature(REQUEST, each)).toMatch(
      /^<wfs:GetFeature .*<wfs:Query typeNames="ex:roads"><fes:Filter/,
    );
  });
});
