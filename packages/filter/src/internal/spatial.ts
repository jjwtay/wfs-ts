import type { BoundingBox } from "@wfs-ts/request";
import type { BBOX, Beyond, DistanceBufferType, DWithin } from "@wfs-ts/wfs20";
import type { Geometry } from "geojson";

import type {
  DistanceOptions,
  GeometryOptions,
  InBoxOptions,
  Operand,
  Predicate,
  SpatialOperator,
} from "../types.js";
import { envelopeElement, geometryElement } from "./geometry.js";
import { subjectOf } from "./operands.js";

/**
 * The geometry of a feature is in some way to another one: `Within` it, for example.
 *
 * @param operator - The way. It is read from the feature to `geometry`: with `"Contains"`, the feature
 * contains it.
 * @param subject - The name of the property that has the geometry of the feature.
 * @param geometry - A geometry of GeoJSON. Its coordinates can also be of another system, with
 * `srsName` in the options.
 * @param options - See {@link GeometryOptions}.
 * @returns The element of the operator.
 * @throws `UnknownAxisOrderError` of `@wfs-ts/request` when the order of the axes of `srsName` is not
 * known and there is no `axisOrder`; `CoordinatesError` of `@gml-ts/parser` when a coordinate is not a
 * finite number.
 *
 * @example
 * ```ts
 * import { spatial } from "@wfs-ts/filter";
 *
 * spatial("Intersects", "ex:geom", { type: "Point", coordinates: [4.9, 52.4] });
 * ```
 */
export function spatial(
  operator: SpatialOperator,
  subject: string | Operand,
  geometry: Geometry,
  options?: GeometryOptions,
): Predicate {
  return {
    kind: operator,
    expression: [subjectOf(subject)],
    content: [geometryElement(geometry, options)],
  };
}

/**
 * A feature is in a box, or at least partly.
 *
 * @param bbox - The box, as `[west, south, east, north]`, whatever the order of the axes.
 * @param options - See {@link InBoxOptions}.
 * @returns The `<BBOX>`.
 * @throws `UnknownAxisOrderError` of `@wfs-ts/request` when the order of the axes of `srsName` is not
 * known and there is no `axisOrder`; `RangeError` when the west is not less than the east, or the south
 * not less than the north.
 *
 * @example
 * ```ts
 * import { and, equalTo, inBox } from "@wfs-ts/filter";
 *
 * and(inBox([3, 50, 7, 54]), equalTo("ex:kind", "road"));
 * ```
 */
export function inBox(bbox: BoundingBox, options: InBoxOptions = {}): BBOX {
  return {
    kind: "BBOX",
    ...(options.property === undefined ? {} : { expression: [subjectOf(options.property)] }),
    content: [envelopeElement(bbox, options)],
  };
}

function buffer(
  subject: string | Operand,
  geometry: Geometry,
  distance: number,
  { unit = "m", ...options }: DistanceOptions = {},
): DistanceBufferType {
  if (!Number.isFinite(distance) || distance < 0) {
    throw new RangeError(`distance has to be a number from 0, got ${distance}`);
  }
  return {
    expression: [subjectOf(subject)],
    content: [geometryElement(geometry, options)],
    Distance: { uom: unit, value: distance },
  };
}

/**
 * A feature is at most some distance away from a geometry.
 *
 * @param subject - The name of the property that has the geometry of the feature.
 * @param geometry - A geometry of GeoJSON; see {@link spatial}.
 * @param distance - The distance, in meters unless the options have a `unit`.
 * @param options - See {@link DistanceOptions}.
 * @returns The `<DWithin>`.
 * @throws The same as {@link spatial}, and `RangeError` when the distance is negative.
 */
export function withinDistance(
  subject: string | Operand,
  geometry: Geometry,
  distance: number,
  options?: DistanceOptions,
): DWithin {
  return { kind: "DWithin", ...buffer(subject, geometry, distance, options) };
}

/**
 * A feature is more than some distance away from a geometry.
 *
 * @param subject - The name of the property that has the geometry of the feature.
 * @param geometry - A geometry of GeoJSON; see {@link spatial}.
 * @param distance - The distance, in meters unless the options have a `unit`.
 * @param options - See {@link DistanceOptions}.
 * @returns The `<Beyond>`.
 * @throws The same as {@link withinDistance}.
 */
export function beyondDistance(
  subject: string | Operand,
  geometry: Geometry,
  distance: number,
  options?: DistanceOptions,
): Beyond {
  return { kind: "Beyond", ...buffer(subject, geometry, distance, options) };
}
