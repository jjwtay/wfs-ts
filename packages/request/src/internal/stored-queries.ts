import type {
  BaseUrl,
  DescribeStoredQueriesOptions,
  RequestOptions,
  StoredQueryOptions,
} from "../types.js";
import { notEmpty } from "./checks.js";
import { pageQuery } from "./page-query.js";
import { encoded, list, optional, requestUrl } from "./url.js";

/**
 * The URL that asks for the list of the queries that a server has ready.
 *
 * @param base - The URL of the operation, as the capabilities have it.
 * @param options - See {@link RequestOptions}.
 * @returns The URL, for `fetch`. `parseStoredQueries` of `@wfs-ts/parser` reads the answer.
 */
export function listStoredQueriesUrl(base: BaseUrl, options: RequestOptions = {}): string {
  return requestUrl(base, "ListStoredQueries", {}, options);
}

/**
 * The URL that asks for the parameters of stored queries.
 *
 * @param base - The URL of the operation, as the capabilities have it.
 * @param options - See {@link DescribeStoredQueriesOptions}.
 * @returns The URL, for `fetch`. `parseStoredQueryDescriptions` of `@wfs-ts/parser` reads the answer.
 * @throws `RangeError` when `ids` is empty.
 */
export function describeStoredQueriesUrl(
  base: BaseUrl,
  options: DescribeStoredQueriesOptions = {},
): string {
  const { ids } = options;
  const query = { STOREDQUERY_ID: ids && list(notEmpty("ids", ids)) };
  return requestUrl(base, "DescribeStoredQueries", query, options);
}

/** The parameters that the request has itself, in upper case. */
const RESERVED: ReadonlySet<string> = new Set([
  "SERVICE",
  "VERSION",
  "REQUEST",
  "STOREDQUERY_ID",
  "COUNT",
  "STARTINDEX",
  "OUTPUTFORMAT",
]);

/**
 * The URL that asks for the features of a stored query.
 *
 * The query `urn:ogc:def:query:OGC-WFS::GetFeatureById`, which every server has, takes an `ID` and
 * gives that feature alone, without a collection around it.
 *
 * @param base - The URL of GetFeature, as the capabilities have it.
 * @param options - The query and its parameters; see {@link StoredQueryOptions}.
 * @returns The URL, for `fetch`.
 * @throws `RangeError` when a parameter of the query has the name of one of the request.
 *
 * @example
 * ```ts
 * import { storedQueryUrl } from "@wfs-ts/request";
 *
 * storedQueryUrl("https://example.com/wfs", {
 *   id: "urn:ogc:def:query:OGC-WFS::GetFeatureById",
 *   parameters: { ID: "roads.1" },
 * });
 * ```
 */
export function storedQueryUrl(base: BaseUrl, options: StoredQueryOptions): string {
  const { id, parameters = {}, outputFormat } = options;
  const taken = Object.keys(parameters).find((name) => RESERVED.has(name.toUpperCase()));
  if (taken !== undefined) {
    throw new RangeError(`parameters cannot have "${taken}", which the request has itself`);
  }
  const query = {
    STOREDQUERY_ID: encoded(id),
    ...Object.fromEntries(
      Object.entries(parameters).map(([name, value]) => [encoded(name), encoded(value)]),
    ),
    ...pageQuery(options),
    OUTPUTFORMAT: optional(outputFormat),
  };
  return requestUrl(base, "GetFeature", query, options);
}
