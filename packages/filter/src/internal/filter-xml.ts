import { buildFilter } from "@wfs-ts/parser";
import type { XmlAdapter } from "@xmlez/adapter";

import type { FilterXmlOptions, Predicate } from "../types.js";
import { finishedAdapter } from "./finished-adapter.js";
import { filterOf } from "./slots.js";

/**
 * Writes a predicate as a `<Filter>` of FES 2.0, for the option `filter` of `getFeatureUrl` of
 * `@wfs-ts/request`. For a long one, such as one with a large polygon, send {@link getFeatureXml}
 * instead: servers and proxies limit the length of a URL.
 *
 * @param predicate - The predicate.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - See {@link FilterXmlOptions}.
 * @returns The XML, without an XML declaration.
 * @throws `RangeError` when `namespaces` has a prefix that the filter uses itself, such as `fes`.
 *
 * @example
 * ```ts
 * import { filterXml, like } from "@wfs-ts/filter";
 * import { getFeatureUrl } from "@wfs-ts/request";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const filter = filterXml(like("ex:name", "A*"), domParserAdapter);
 * const url = getFeatureUrl("https://example.com/wfs", { typeName: "ex:roads", filter });
 * ```
 */
export function filterXml(
  predicate: Predicate,
  adapter: XmlAdapter,
  { namespaces }: FilterXmlOptions = {},
): string {
  return buildFilter(filterOf(predicate), finishedAdapter(adapter, namespaces));
}
