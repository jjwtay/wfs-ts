/** Sends a filter with every operator that a server lists, and compares the numbers of features. */
import {
  and,
  atLeast,
  atMost,
  between,
  beyondDistance,
  equalTo,
  greaterThan,
  hasId,
  inBox,
  isNil,
  isNull,
  lessThan,
  like,
  not,
  notEqualTo,
  or,
  type Predicate,
  spatial,
  type SpatialOperator,
  temporal,
  type TemporalOperator,
  withinDistance,
} from "@wfs-ts/filter";
import type { BoundingBox } from "@wfs-ts/request";
import type { FilterCapabilities } from "@wfs-ts/wfs20";
import type { Point, Polygon } from "geojson";

import type { Fields } from "./servers.ts";

/** How many features fit a filter. It throws what a server says that refuses it. */
export type Count = (filter: Predicate) => Promise<number>;

const PERIOD = { start: "2020-01-01T00:00:00Z", end: "2100-01-01T00:00:00Z" };
/** Those that are for a moment. The others are for a period. */
const OF_MOMENTS: readonly string[] = ["After", "Before", "TEquals"];

const polygonOf = ([west, south, east, north]: BoundingBox): Polygon => ({
  type: "Polygon",
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ],
});

const namesOf = (operators: readonly { readonly name?: string }[] = []): readonly string[] =>
  operators.flatMap(({ name }) => (name === undefined ? [] : [name]));

/** How many filters are sent at a time, to go easy on servers that others pay for. */
const AT_A_TIME = 3;

/** Runs `run` for each of `items`, a few at a time. */
async function inTurns<T>(items: readonly T[], run: (item: T) => Promise<void>): Promise<void> {
  const left = [...items];
  const work = async (): Promise<void> => {
    const item = left.shift();
    if (item !== undefined) {
      await run(item);
      await work();
    }
  };
  await Promise.all(Array.from({ length: AT_A_TIME }, work));
}

/** A predicate for each operator that the server lists. */
function predicatesOf(
  capabilities: FilterCapabilities,
  { geometry, text, number, time }: Fields,
  bbox: BoundingBox,
): ReadonlyMap<string, Predicate> {
  const [west, south] = bbox;
  const point: Point = { type: "Point", coordinates: [west, south] };
  const known: Readonly<Record<string, Predicate>> = {
    PropertyIsEqualTo: equalTo(...text),
    PropertyIsNotEqualTo: notEqualTo(...text),
    PropertyIsLessThan: lessThan(...number),
    PropertyIsGreaterThan: greaterThan(...number),
    PropertyIsLessThanOrEqualTo: atMost(...number),
    PropertyIsGreaterThanOrEqualTo: atLeast(...number),
    PropertyIsBetween: between(number[0], 0, number[1]),
    PropertyIsLike: like(text[0], `${text[1].slice(0, 2)}*`),
    PropertyIsNull: isNull(text[0]),
    PropertyIsNil: isNil(text[0]),
    BBOX: inBox(bbox, { property: geometry }),
    DWithin: withinDistance(geometry, point, 100, { unit: "km" }),
    Beyond: beyondDistance(geometry, point, 100, { unit: "km" }),
  };
  const { Scalar_Capabilities, Spatial_Capabilities, Temporal_Capabilities } = capabilities;
  return new Map([
    ...namesOf(Scalar_Capabilities?.ComparisonOperators?.ComparisonOperator).map(
      (name) => [name, known[name] ?? isNull(name)] as const,
    ),
    ...namesOf(Spatial_Capabilities?.SpatialOperators.SpatialOperator).map(
      (name) =>
        [name, known[name] ?? spatial(name as SpatialOperator, geometry, polygonOf(bbox))] as const,
    ),
    ...(time === undefined
      ? []
      : namesOf(Temporal_Capabilities?.TemporalOperators.TemporalOperator).map(
          (name) =>
            [
              name,
              temporal(
                name as TemporalOperator,
                time,
                OF_MOMENTS.includes(name) ? PERIOD.start : PERIOD,
              ),
            ] as const,
        )),
    ["And", and(equalTo(...text), not(equalTo(...text)))],
    ["Or", or(equalTo(...text), not(equalTo(...text)))],
    ["BBOX without a property", inBox(bbox)],
    ...(time === undefined
      ? []
      : [
          ["later than a Date", greaterThan(time, new Date(PERIOD.start))] as const,
          ["until a Date", atMost(time, new Date(PERIOD.start))] as const,
        ]),
  ]);
}

/** The filters that split all features in two parts. */
const PARTS = [
  ["PropertyIsEqualTo", "PropertyIsNotEqualTo"],
  ["PropertyIsLessThan", "PropertyIsGreaterThanOrEqualTo"],
  ["PropertyIsGreaterThan", "PropertyIsLessThanOrEqualTo"],
  ["Intersects", "Disjoint"],
  ["DWithin", "Beyond"],
  ["And", "Or"],
  ["later than a Date", "until a Date"],
] as const;

/** Checks the filters of a server, of whose features there are `total`, and one has the identifier `id`. */
export async function checkFilters(
  capabilities: FilterCapabilities,
  { fields, bbox, total, id }: { fields: Fields; bbox: BoundingBox; total: number; id: string },
  count: Count,
  tell: (problem: string) => unknown,
): Promise<number> {
  const counts = new Map<string, number>();
  const { refused = [], wrong = [] } = fields;
  const predicates = new Map([
    ...predicatesOf(capabilities, fields, fields.around ?? bbox),
    ["ResourceId", hasId(id)] as const,
  ]);
  await inTurns([...predicates], async ([name, predicate]) => {
    try {
      counts.set(name, await count(predicate));
      if (refused.includes(name)) {
        tell(`${name} is not refused any more`);
      }
    } catch (error) {
      if (!refused.includes(name)) {
        tell(`${name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  });
  for (const [one, other] of PARTS) {
    const [first, second] = [counts.get(one), counts.get(other)];
    if (
      first !== undefined &&
      second !== undefined &&
      first + second !== total &&
      !wrong.includes(other)
    ) {
      tell(`${one} has ${first} and ${other} ${second}, of ${total}`);
    }
  }
  // With the operands the other way round, `Contains` would have what `Within` has.
  const [within = 0, contains = 0] = [counts.get("Within"), counts.get("Contains")];
  if (within === 0 || contains !== 0) {
    tell(`${within} are within the box, and ${contains} contain it`);
  }
  if (counts.get("ResourceId") !== 1 || counts.get("PropertyIsLike") === 0) {
    tell("an identifier or a pattern does not find what it should");
  }
  return counts.size;
}
