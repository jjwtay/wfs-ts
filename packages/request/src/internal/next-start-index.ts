import type { PageInfo, PageOptions } from "../types.js";

/**
 * The `startIndex` for the features after those of an answer, or `undefined` when there are none.
 *
 * It goes by the counts of the answer where it can. The link to the next page cannot be relied on:
 * servers leave it out when there are more features, or give it when there are none.
 *
 * When the server does not know how many features there are, and its page is full, there can be one
 * request too many, whose answer is empty. Without a `sortBy`, a server may give the features in
 * another order for each page.
 *
 * @param options - The options of the request that was answered.
 * @param info - What the answer says, as `parseResultInfo` of `@wfs-ts/parser` gives it.
 * @returns The `startIndex` for the next request, or `undefined`.
 *
 * @example
 * ```ts
 * import { parseResultInfo } from "@wfs-ts/parser";
 * import { getFeatureUrl, nextStartIndex } from "@wfs-ts/request";
 *
 * let startIndex: number | undefined = 0;
 * while (startIndex !== undefined) {
 *   const options = { typeName: "ex:roads", sortBy: ["ex:id"], count: 1000, startIndex };
 *   const xml = await (await fetch(getFeatureUrl(url, options))).text();
 *   // Read the features with @gml-ts/parser.
 *   startIndex = nextStartIndex(options, parseResultInfo(xml, adapter));
 * }
 * ```
 */
export function nextStartIndex(options: PageOptions, info: PageInfo): number | undefined {
  const { count, startIndex = 0 } = options;
  const { matched, returned = 0, next } = info;
  const end = startIndex + returned;
  const hasMore =
    matched === undefined
      ? next !== undefined || (count !== undefined && returned >= count)
      : end < matched;
  return returned > 0 && hasMore ? end : undefined;
}
