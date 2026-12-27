import type { BaseUrl, GetCapabilitiesOptions } from "../types.js";
import { encoded, list, optional, requestUrl } from "./url.js";

/**
 * The URL that asks a server for its capabilities.
 *
 * @param base - The URL of the server. Parameters in it are kept, unless the request has them too.
 * @param options - See {@link GetCapabilitiesOptions}.
 * @returns The URL, for `fetch`.
 *
 * @example
 * ```ts
 * import { getCapabilitiesUrl } from "@wfs-ts/request";
 *
 * getCapabilitiesUrl("https://example.com/wfs");
 * // "https://example.com/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities&ACCEPTVERSIONS=2.0.0"
 * ```
 */
export function getCapabilitiesUrl(base: BaseUrl, options: GetCapabilitiesOptions = {}): string {
  const { version = "2.0.0", sections, updateSequence } = options;
  const query = {
    ACCEPTVERSIONS: encoded(version),
    SECTIONS: sections && list(sections),
    UPDATESEQUENCE: optional(updateSequence),
  };
  return requestUrl(base, "GetCapabilities", query, options);
}
