import type { Filter, UnaryLogicOpType } from "@wfs-ts/wfs20";

import type { Predicate } from "../types.js";

/** Where `<Filter>` and `<Not>` have a predicate: they have a property for each group of them. */
export function slotOf(predicate: Predicate): UnaryLogicOpType {
  switch (predicate.kind) {
    case "PropertyIsEqualTo":
    case "PropertyIsNotEqualTo":
    case "PropertyIsLessThan":
    case "PropertyIsGreaterThan":
    case "PropertyIsLessThanOrEqualTo":
    case "PropertyIsGreaterThanOrEqualTo":
    case "PropertyIsLike":
    case "PropertyIsNull":
    case "PropertyIsNil":
    case "PropertyIsBetween":
      return { comparisonOps: predicate };
    case "Equals":
    case "Disjoint":
    case "Touches":
    case "Within":
    case "Overlaps":
    case "Crosses":
    case "Intersects":
    case "Contains":
    case "DWithin":
    case "Beyond":
    case "BBOX":
      return { spatialOps: predicate };
    case "And":
    case "Or":
    case "Not":
      return { logicOps: predicate };
    case "Function":
      return { Function: predicate };
    case "ResourceId":
      return { ResourceId: [predicate] };
    default:
      return { temporalOps: predicate };
  }
}

/**
 * The `<Filter>` that has a predicate, for requests that you write yourself. {@link filterXml} and
 * {@link getFeatureXml} do this by themselves.
 *
 * @param predicate - The predicate. The identifiers of {@link hasId} are listed in the filter itself.
 * @returns The element, typed by `@wfs-ts/wfs20`.
 */
export function filterOf(predicate: Predicate): Filter {
  if (predicate.kind === "Or") {
    const { items = [] } = predicate;
    const ids = items.flatMap((item) => (item.kind === "ResourceId" ? [item] : []));
    if (ids.length === items.length) {
      return { kind: "Filter", ResourceId: ids };
    }
  }
  return { kind: "Filter", ...slotOf(predicate) };
}
