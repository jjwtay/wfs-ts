import { filterOf, type Predicate } from "@wfs-ts/filter";
import type { PropertyType, Update } from "@wfs-ts/wfs20";

import type { UpdateOptions } from "../types.js";
import { commonAttributes } from "./common-attributes.js";
import { findField } from "./find-field.js";
import { valueNodes } from "./value-nodes.js";

function propertyOf(name: string, value: unknown, options: UpdateOptions): PropertyType {
  const field = findField(name.replace(/^.*[/:]/, ""), options.fields);
  const ValueReference = { value: name };
  return value === null
    ? { ValueReference }
    : { ValueReference, Value: { content: valueNodes(name, value, field, options) } };
}

/**
 * Changes some properties of features, and keeps the others.
 *
 * @param typeName - The name of the feature type, as the capabilities have it.
 * @param values - The new value of each property: a string, number, boolean, `Date` or geometry of
 * GeoJSON. `null` takes the value away, and `undefined` changes nothing. GeoServer makes `{}` of an
 * empty string.
 * @param predicate - Which features to change, from `@wfs-ts/filter`, or `"all"` for every feature of
 * the type.
 * @param options - See {@link UpdateOptions}.
 * @returns The `<Update>`.
 * @throws `RangeError` when there is nothing to change, or a property that is not one of `fields`;
 * `TypeError` for a value of another kind, or without a predicate; and `UnknownAxisOrderError` as
 * {@link insert}.
 *
 * @example
 * ```ts
 * import { hasId } from "@wfs-ts/filter";
 * import { update } from "@wfs-ts/transaction";
 *
 * update("ex:roads", { "ex:lanes": 3 }, hasId("roads.12"));
 * ```
 */
export function update(
  typeName: string,
  values: Readonly<Record<string, unknown>>,
  predicate: Predicate | "all",
  options: UpdateOptions = {},
): Update {
  const Property = Object.entries(values).flatMap(([name, value]) =>
    value === undefined ? [] : [propertyOf(name, value, options)],
  );
  if (Property.length === 0) {
    throw new RangeError("update needs at least one property to change");
  }
  return {
    kind: "Update",
    ...commonAttributes(options),
    typeName,
    Property,
    // Without a filter, a server changes every feature: that is never done by accident.
    ...(predicate !== "all" && { Filter: filterOf(predicate) }),
  };
}
