import type { Filter, GetFeature, Transaction } from "@wfs-ts/wfs20";
import type { XmlAdapter } from "@xmlez/adapter";

import {
  buildFilter as writeFilter,
  buildGetFeature as writeGetFeature,
  buildTransaction as writeTransaction,
} from "../generated/wfs20.xml.js";

/**
 * Writes a filter of FES 2.0 as XML. `@wfs-ts/filter` has functions that make filters, and
 * `filterXml` to write those.
 *
 * In the spatial and temporal operators, what is in `expression` is written before `content`: the
 * property, and then the geometry or the time.
 *
 * @param filter - The `<Filter>` element, typed by `@wfs-ts/wfs20`.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration.
 */
export function buildFilter(filter: Filter, adapter: XmlAdapter): string {
  return writeFilter(filter, adapter);
}

/**
 * Writes a GetFeature request as XML, to send with `POST`. It can have what a URL cannot, such as more
 * than one query. `getFeatureXml` of `@wfs-ts/filter` makes a request for one.
 *
 * @param request - The `<GetFeature>` element, typed by `@wfs-ts/wfs20`.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration.
 */
export function buildGetFeature(request: GetFeature, adapter: XmlAdapter): string {
  return writeGetFeature(request, adapter);
}

/**
 * Writes a Transaction request as XML, to send with `POST`. `@wfs-ts/transaction` has functions that
 * make its actions, and `transactionXml` to write those.
 *
 * @param request - The `<Transaction>` element, typed by `@wfs-ts/wfs20`.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration.
 */
export function buildTransaction(request: Transaction, adapter: XmlAdapter): string {
  return writeTransaction(request, adapter);
}
