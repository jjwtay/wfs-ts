import { buildGetFeature } from "@wfs-ts/parser";
import type { SortProperty } from "@wfs-ts/request";
import type { GetFeature, Query, SortPropertyType } from "@wfs-ts/wfs20";
import type { XmlAdapter } from "@xmlez/adapter";

import type { GetFeatureXmlOptions } from "../types.js";
import { notEmpty, whole } from "./checks.js";
import { finishedAdapter } from "./finished-adapter.js";
import { filterOf } from "./slots.js";

function sortProperty(item: string | SortProperty): SortPropertyType {
  const { property, descending = false } = typeof item === "string" ? { property: item } : item;
  return { ValueReference: property, SortOrder: descending ? "DESC" : "ASC" };
}

function queryOf(options: GetFeatureXmlOptions): Query {
  const { typeName, srsName, propertyNames, filter, sortBy } = options;
  return {
    kind: "Query",
    typeNames: [typeName],
    ...(srsName !== undefined && { srsName }),
    ...(propertyNames !== undefined && {
      PropertyName: notEmpty("propertyNames", propertyNames).map(
        (value) => ({ kind: "PropertyName", value }) as const,
      ),
    }),
    ...(filter !== undefined && { Filter: filterOf(filter) }),
    ...(sortBy !== undefined && {
      SortBy: { SortProperty: notEmpty("sortBy", sortBy).map(sortProperty) },
    }),
  };
}

function requestOf(options: GetFeatureXmlOptions): GetFeature {
  const { version = "2.0.0", count, startIndex, hitsOnly = false, outputFormat } = options;
  return {
    kind: "GetFeature",
    service: "WFS",
    version,
    ...(startIndex !== undefined && { startIndex: whole("startIndex", startIndex) }),
    ...(count !== undefined && { count: whole("count", count) }),
    ...(hitsOnly && { resultType: "hits" as const }),
    ...(outputFormat !== undefined && { outputFormat }),
    AbstractQueryExpression: [queryOf(options)],
  };
}

/**
 * Writes a GetFeature request as XML, to send with `POST` and the content type `text/xml`. It has no
 * limit for the length of the filter, as a URL has. `findOperation` of `@wfs-ts/parser` gives the URL
 * to send it to, as `postUrl`.
 *
 * @param options - Which features to give; see {@link GetFeatureXmlOptions}.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration.
 * @throws `RangeError` when a value makes no sense, such as a negative `count`, or when `namespaces` has
 * a prefix that the request uses itself, such as `wfs`.
 *
 * @example
 * ```ts
 * import { getFeatureXml, spatial } from "@wfs-ts/filter";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const body = getFeatureXml(
 *   { typeName: "ex:roads", filter: spatial("Within", "ex:geom", polygon) },
 *   domParserAdapter,
 * );
 * await fetch(postUrl, { method: "POST", headers: { "content-type": "text/xml" }, body });
 * ```
 */
export function getFeatureXml(options: GetFeatureXmlOptions, adapter: XmlAdapter): string {
  return buildGetFeature(requestOf(options), finishedAdapter(adapter, options.namespaces));
}
