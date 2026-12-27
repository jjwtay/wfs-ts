import type { Not } from "@wfs-ts/wfs20";

import type { Predicate } from "../types.js";
import { notEmpty } from "./checks.js";
import { slotOf } from "./slots.js";

function joined(kind: "And" | "Or", name: string, items: readonly Predicate[]): Predicate {
  const [first, ...rest] = notEmpty(name, items);
  // WFS wants two at least.
  return first !== undefined && rest.length === 0 ? first : { kind, items };
}

/**
 * All of the predicates are fulfilled.
 *
 * @param predicates - The predicates. A single one is given back as it is.
 * @returns The `<And>`.
 * @throws `RangeError` when there are none.
 *
 * @example
 * ```ts
 * import { and, atLeast, equalTo, not } from "@wfs-ts/filter";
 *
 * and(atLeast("ex:lanes", 2), not(equalTo("ex:surface", "gravel")));
 * ```
 */
export function and(...predicates: readonly Predicate[]): Predicate {
  return joined("And", "and", predicates);
}

/**
 * At least one of the predicates is fulfilled.
 *
 * @param predicates - The predicates. A single one is given back as it is.
 * @returns The `<Or>`.
 * @throws `RangeError` when there are none.
 */
export function or(...predicates: readonly Predicate[]): Predicate {
  return joined("Or", "or", predicates);
}

/**
 * A predicate is not fulfilled.
 *
 * @param predicate - The predicate.
 * @returns The `<Not>`.
 */
export function not(predicate: Predicate): Not {
  return { kind: "Not", ...slotOf(predicate) };
}

/**
 * A feature has one of some identifiers.
 *
 * @param ids - The identifiers, which are the `gml:id` of the features.
 * @returns The `<ResourceId>`, or an `<Or>` with one for each.
 * @throws `RangeError` when there are none.
 */
export function hasId(...ids: readonly string[]): Predicate {
  return joined(
    "Or",
    "hasId",
    ids.map((rid) => ({ kind: "ResourceId", rid }) as const),
  );
}
