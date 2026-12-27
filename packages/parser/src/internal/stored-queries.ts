import type { StoredQueryDescriptionType, StoredQueryListItemType } from "@wfs-ts/wfs20";
import type { XmlAdapter } from "@xmlez/adapter";

import {
  parseDescribeStoredQueriesResponse,
  parseListStoredQueriesResponse,
} from "../generated/wfs20.xml.js";
import type { ParseOptions } from "../types.js";
import { readOptions } from "./read-options.js";
import { answerAdapter } from "./refuse-exception.js";

/**
 * Parses the answer to ListStoredQueries: the queries that a server has ready, by their `id`. Every
 * server of WFS 2.0 has at least the one that gives a feature by its identifier.
 *
 * @param xml - The `<ListStoredQueriesResponse>` document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The queries, in the order of the document.
 * @throws {@link ServerExceptionError} when it is an exception; `XmlDataError` from `@xmlez/adapter`
 * when it is another document; and what the adapter throws when `xml` is not well-formed.
 */
export function parseStoredQueries(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): readonly StoredQueryListItemType[] {
  const { parsed } = answerAdapter(xml, adapter);
  return parseListStoredQueriesResponse(xml, parsed, readOptions(options)).StoredQuery ?? [];
}

/**
 * Parses the answer to DescribeStoredQueries: the parameters that each query takes, with their types.
 *
 * @param xml - The `<DescribeStoredQueriesResponse>` document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The descriptions, in the order of the document.
 * @throws {@link ServerExceptionError} when it is an exception; `XmlDataError` from `@xmlez/adapter`
 * when it is another document; and what the adapter throws when `xml` is not well-formed.
 */
export function parseStoredQueryDescriptions(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): readonly StoredQueryDescriptionType[] {
  const { parsed } = answerAdapter(xml, adapter);
  const response = parseDescribeStoredQueriesResponse(xml, parsed, readOptions(options));
  return response.StoredQueryDescription ?? [];
}
