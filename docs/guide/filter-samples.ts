/** The filters of the page about them: their code, and what it makes. */
import {
  and,
  atLeast,
  between,
  equalTo,
  filterXml,
  greaterThan,
  hasId,
  inBox,
  isNull,
  like,
  not,
  or,
  type Predicate,
  spatial,
  temporal,
  withinDistance,
} from "@wfs-ts/filter";
import { saxAdapter } from "@xmlez/adapter-sax";
import type { Point } from "geojson";

/** A filter, as code and made. */
export interface FilterSample {
  readonly code: string;
  readonly filter: Predicate;
}

export const point: Point = { type: "Point", coordinates: [4.9, 52.4] };

export const COMPARISONS: readonly FilterSample[] = [
  { code: 'equalTo("ex:surface", "gravel")', filter: equalTo("ex:surface", "gravel") },
  { code: 'between("ex:lanes", 2, 4)', filter: between("ex:lanes", 2, 4) },
  { code: 'like("ex:name", "A*")', filter: like("ex:name", "A*") },
  { code: 'isNull("ex:name")', filter: isNull("ex:name") },
  { code: 'hasId("roads.12", "roads.13")', filter: hasId("roads.12", "roads.13") },
];

export const LOGIC: readonly FilterSample[] = [
  {
    code: 'and(atLeast("ex:lanes", 2), not(equalTo("ex:status", "closed")))',
    filter: and(atLeast("ex:lanes", 2), not(equalTo("ex:status", "closed"))),
  },
  {
    code: 'or(equalTo("ex:kind", "main"), greaterThan("ex:width", 7.5))',
    filter: or(equalTo("ex:kind", "main"), greaterThan("ex:width", 7.5)),
  },
];

export const PLACES: readonly FilterSample[] = [
  {
    code: 'inBox([3, 50, 7, 54], { property: "ex:geom" })',
    filter: inBox([3, 50, 7, 54], { property: "ex:geom" }),
  },
  {
    code: 'spatial("Intersects", "ex:geom", point)',
    filter: spatial("Intersects", "ex:geom", point),
  },
  {
    code: 'withinDistance("ex:geom", point, 500)',
    filter: withinDistance("ex:geom", point, 500),
  },
];

export const TIMES: readonly FilterSample[] = [
  {
    code: 'greaterThan("ex:built", new Date("2026-01-01"))',
    filter: greaterThan("ex:built", new Date("2026-01-01")),
  },
  {
    code: 'temporal("During", "ex:built", { start: "2026-01-01", end: "2026-02-01" })',
    filter: temporal("During", "ex:built", { start: "2026-01-01", end: "2026-02-01" }),
  },
];

/** The XML of `filter`, with a line for each element that has others in it. */
export function linesOf(filter: Predicate): string {
  let depth = 0;
  return filterXml(filter, saxAdapter)
    .replaceAll("><", ">\n<")
    .split("\n")
    .map((line) => {
      const [closes, opens] = [line.startsWith("</"), !/<\/|\/>/.test(line)];
      depth -= closes ? 1 : 0;
      const indented = `${"  ".repeat(depth)}${line}`;
      depth += opens ? 1 : 0;
      return indented;
    })
    .join("\n");
}
