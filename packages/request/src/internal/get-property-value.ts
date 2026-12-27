import type { BaseUrl, GetPropertyValueOptions } from "../types.js";
import { featureQuery } from "./feature-query.js";
import { encoded, requestUrl } from "./url.js";

/**
 * The URL that asks for the values of one property, without the rest of the features.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in it are kept,
 * unless the request has them too.
 * @param options - Which property, and of which features; see {@link GetPropertyValueOptions}.
 * @returns The URL, for `fetch`.
 * @throws The same as {@link getFeatureUrl}.
 */
export function getPropertyValueUrl(base: BaseUrl, options: GetPropertyValueOptions): string {
  const query = { ...featureQuery(options), VALUEREFERENCE: encoded(options.valueReference) };
  return requestUrl(base, "GetPropertyValue", query, options);
}
