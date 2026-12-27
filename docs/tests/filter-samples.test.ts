import { runInNewContext } from "node:vm";

import * as filters from "@wfs-ts/filter";
import { describe, expect, it } from "vitest";

import { COMPARISONS, linesOf, LOGIC, PLACES, point, TIMES } from "../guide/filter-samples.ts";

describe("the filters of the guide", () => {
  it.each([...COMPARISONS, ...LOGIC, ...PLACES, ...TIMES])(
    "are what their code makes: $code",
    ({ code, filter }) => {
      expect(linesOf(runInNewContext(code, { ...filters, point, Date }))).toBe(linesOf(filter));
    },
  );
});
