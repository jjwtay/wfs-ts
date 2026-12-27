import type { ExceptionReport } from "@wfs-ts/wfs20";
import type { XmlAdapter } from "@xmlez/adapter";

import { parseExceptionReport } from "../generated/wfs20.xml.js";
import type { ParseOptions } from "../types.js";
import { isOldReport, oldReport } from "./old-exception.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { readOptions } from "./read-options.js";

/** WFS 1.1.0 has the same elements in the namespace of OWS 1.0. */
const NAMESPACE_ALIASES = {
  "http://www.opengis.net/ows": "http://www.opengis.net/ows/1.1",
} as const;

/**
 * Parses the exceptions that a server gives in place of what was asked for. The HTTP status is
 * different for each server: 400 and 500 have been seen for the same mistake.
 *
 * Those of WFS 1.1.0 and 1.0.0 are read too, and given in the form of 2.0.
 *
 * @param xml - The `<ExceptionReport>` document, or `<ServiceExceptionReport>` of WFS 1.0.0.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The `<ExceptionReport>` root element, typed by `@wfs-ts/wfs20`.
 * @throws `XmlDataError` from `@xmlez/adapter` when it is another document; and what the adapter
 * throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseException } from "@wfs-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * for (const { exceptionCode, ExceptionText } of parseException(xml, domParserAdapter).Exception) {
 *   console.error(exceptionCode, ExceptionText?.join(" "));
 * }
 * ```
 */
export function parseException(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): ExceptionReport {
  const document = adapter.parse(xml);
  const [root] = document;
  return isOldReport(root)
    ? oldReport(root)
    : parseExceptionReport(xml, parsedAdapter(adapter, document), {
        ...readOptions(options),
        namespaceAliases: NAMESPACE_ALIASES,
      });
}
