import { filterOf, type Predicate } from "@wfs-ts/filter";
import type { Replace } from "@wfs-ts/wfs20";
import type { Feature, Geometry } from "geojson";

import type { FeatureOptions } from "../types.js";
import { commonAttributes } from "./common-attributes.js";
import { featureElement } from "./feature-element.js";

/**
 * Puts a feature in the place of another one. What the new one does not have is gone; {@link update}
 * changes only some properties.
 *
 * GeoServer stores the coordinates as they are written, whatever their system: a point in degrees can end up
 * with its axes swapped. Use {@link update} there, with `null` for what is to be gone.
 *
 * @param feature - The new feature, as for {@link insert}.
 * @param predicate - Which feature to replace, mostly `hasId` of `@wfs-ts/filter`.
 * @param options - See {@link FeatureOptions}.
 * @returns The `<Replace>`.
 * @throws The same as {@link insert}.
 */
export function replace(
  feature: Feature<Geometry | null>,
  predicate: Predicate,
  options: FeatureOptions,
): Replace {
  return {
    kind: "Replace",
    ...commonAttributes(options),
    content: [featureElement(feature, options)],
    Filter: filterOf(predicate),
  };
}
