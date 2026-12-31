import type { WFSCapabilities } from "@wfs-ts/wfs20";
import { getAttributes, getTagName, type XmlAdapter, type XmlDocument } from "@xmlez/adapter";

import { buildWFSCapabilities, parseWFSCapabilities } from "../generated/wfs20.xml.js";
import type { ParseOptions } from "../types.js";
import { readOptions } from "./read-options.js";
import { answerAdapter } from "./refuse-exception.js";
import { UnsupportedVersionError } from "./unsupported-version.js";

/** Throws when `document` has the capabilities of another version than 2.0. */
function checkVersion([root]: XmlDocument): void {
  const version = getAttributes(root)["version"];
  if (/^(?:.*:)?WFS_Capabilities$/.test(getTagName(root)) && !version?.startsWith("2.0")) {
    throw new UnsupportedVersionError(version);
  }
}

/**
 * Parses the capabilities of a WFS 2.0 server: its feature types, where it takes each operation, and
 * the filters that it has.
 *
 * @param xml - The capabilities document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The `<WFS_Capabilities>` root element, typed by `@wfs-ts/wfs20`.
 * @throws {@link UnsupportedVersionError} when the document is of another version of WFS;
 * {@link ServerExceptionError} when it is an exception, with what the server says; `XmlDataError`
 * from `@xmlez/adapter` when it is another document, and with `errors: "throw"` also when content
 * does not fit the types; and what the adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseCapabilities } from "@wfs-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const { FeatureTypeList } = parseCapabilities(xml, domParserAdapter, {
 *   onReport: ({ message, name, path }) => console.warn(message, name, path),
 * });
 * FeatureTypeList?.FeatureType.map(({ Name }) => Name);
 * ```
 */
export function parseCapabilities(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): WFSCapabilities {
  const { document, parsed } = answerAdapter(xml, adapter);
  checkVersion(document);
  return parseWFSCapabilities(xml, parsed, readOptions(options));
}

/**
 * Writes capabilities as XML, with the elements of WFS in the default namespace.
 *
 * What {@link parseCapabilities} filled in is written too. An empty `Conformance`, for example, can
 * be read again, but is not valid by the schema.
 *
 * @param capabilities - The `<WFS_Capabilities>` root element, typed by `@wfs-ts/wfs20`.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration.
 *
 * @example
 * ```ts
 * import { buildCapabilities } from "@wfs-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const xml = `<?xml version="1.0"?>${buildCapabilities(capabilities, domParserAdapter)}`;
 * ```
 */
export function buildCapabilities(capabilities: WFSCapabilities, adapter: XmlAdapter): string {
  return buildWFSCapabilities(capabilities, adapter, {
    prefixes: { "http://www.opengis.net/wfs/2.0": "" },
  });
}
