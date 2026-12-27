import { filterOf, type Predicate } from "@wfs-ts/filter";
import type { Delete } from "@wfs-ts/wfs20";

import type { ActionOptions } from "../types.js";
import { commonAttributes } from "./common-attributes.js";

/**
 * Removes features.
 *
 * @param typeName - The name of the feature type, as the capabilities have it.
 * @param predicate - Which features to remove, from `@wfs-ts/filter`.
 * @param options - See {@link ActionOptions}.
 * @returns The `<Delete>`.
 *
 * @example
 * ```ts
 * import { hasId } from "@wfs-ts/filter";
 * import { remove } from "@wfs-ts/transaction";
 *
 * remove("ex:roads", hasId("roads.12"));
 * ```
 */
export function remove(
  typeName: string,
  predicate: Predicate,
  options: ActionOptions = {},
): Delete {
  return {
    kind: "Delete",
    ...commonAttributes(options),
    typeName,
    Filter: filterOf(predicate),
  };
}
