import type { BaseUrl, DescribeFeatureTypeOptions } from "../types.js";
import { notEmpty } from "./checks.js";
import { list, optional, requestUrl } from "./url.js";

/**
 * The URL that asks for the schema of feature types, which has their properties.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in it are kept,
 * unless the request has them too.
 * @param options - See {@link DescribeFeatureTypeOptions}.
 * @returns The URL, for `fetch`.
 * @throws `RangeError` when `typeNames` is empty.
 */
export function describeFeatureTypeUrl(
  base: BaseUrl,
  options: DescribeFeatureTypeOptions = {},
): string {
  const { typeNames, outputFormat } = options;
  const query = {
    TYPENAME: typeNames && list(notEmpty("typeNames", typeNames)),
    OUTPUTFORMAT: optional(outputFormat),
  };
  return requestUrl(base, "DescribeFeatureType", query, options);
}
