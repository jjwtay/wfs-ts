import type { Insert } from "@wfs-ts/wfs20";
import type { Feature, Geometry } from "geojson";

import type { FeatureOptions } from "../types.js";
import { commonAttributes } from "./common-attributes.js";
import { featureElement } from "./feature-element.js";

/**
 * Adds features.
 *
 * A property without a value is left out, and one with an array is written once for each item. The
 * server chooses the identifiers: {@link insertedIds} gives them from its answer.
 *
 * @param features - A feature of GeoJSON, or several ones. Their coordinates can also be of another
 * system, with `srsName` in the options.
 * @param options - See {@link FeatureOptions}.
 * @returns The `<Insert>`.
 * @throws `RangeError` when there is no feature, or a property that cannot be written; `TypeError` for a
 * value that is an object other than a `Date` or a geometry; `UnknownAxisOrderError` of
 * `@wfs-ts/request` when the order of the axes of `srsName` is not known and there is no `axisOrder`.
 *
 * @example
 * ```ts
 * import { insert } from "@wfs-ts/transaction";
 *
 * insert(feature, {
 *   typeName: "ex:roads",
 *   namespace: "http://example.com/ex",
 *   fields, // of the feature type, from parseFeatureTypes of @wfs-ts/schema
 * });
 * ```
 */
export function insert(
  features: Feature<Geometry | null> | readonly Feature<Geometry | null>[],
  options: FeatureOptions,
): Insert {
  const list = "type" in features ? [features] : features;
  if (list.length === 0) {
    throw new RangeError("insert needs at least one feature");
  }
  return {
    kind: "Insert",
    ...commonAttributes(options),
    content: list.map((feature) => featureElement(feature, options)),
  };
}
