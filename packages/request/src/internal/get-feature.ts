import type { BaseUrl, GetFeatureOptions } from "../types.js";
import { notEmpty } from "./checks.js";
import { featureQuery } from "./feature-query.js";
import { list, requestUrl } from "./url.js";

/**
 * The URL that asks for features of a type. The box is `[west, south, east, north]` for every
 * coordinate reference system; it is written in the order of the axes that the system has.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in it are kept,
 * unless the request has them too.
 * @param options - Which features to give; see {@link GetFeatureOptions}.
 * @returns The URL, for `fetch`. `@gml-ts/parser` reads the answer.
 * @throws {@link UnknownAxisOrderError} when the order of the axes is not known and there is no
 * `axisOrder`; `RangeError` when a value makes no sense, such as a box whose west is not less than
 * its east, or when there is more than one of `bbox`, `filter` and `resourceIds`.
 *
 * @example
 * ```ts
 * import { getFeatureUrl } from "@wfs-ts/request";
 *
 * const url = getFeatureUrl("https://example.com/wfs", {
 *   typeName: "ex:roads",
 *   srsName: "urn:ogc:def:crs:EPSG::4326", // for GeoJSON
 *   bbox: [3, 50, 7, 54], // written as BBOX=50,3,54,7,urn:ogc:def:crs:EPSG::4326
 *   count: 100,
 * });
 * ```
 */
export function getFeatureUrl(base: BaseUrl, options: GetFeatureOptions): string {
  const { propertyNames, hitsOnly = false } = options;
  const query = {
    ...featureQuery(options),
    PROPERTYNAME: propertyNames && list(notEmpty("propertyNames", propertyNames)),
    RESULTTYPE: hitsOnly ? "hits" : undefined,
  };
  return requestUrl(base, "GetFeature", query, options);
}
