import type { WFSCapabilities } from "@wfs-ts/wfs20";
import { getAttributes, getTagName, XmlDataError, type XmlAdapter, type XmlDocument } from "@xmlez/adapter";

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
  const capabilities = parseWFSCapabilities(xml, parsed, readOptions(options));
  const provider = capabilities.ServiceProvider;
  if (provider !== undefined && provider.ServiceContact === undefined) {
    const error = new XmlDataError(
      "/WFS_Capabilities/ServiceProvider/ServiceContact",
      "missing required value",
    );
    if (options?.errors === "throw") throw error;
    options?.onReport?.({
      reason: "invalid",
      path: "/WFS_Capabilities/ServiceProvider",
      name: "{http://www.opengis.net/ows/1.1}ServiceProvider",
      message: error.message,
      error,
    });
  }
  return capabilities;
}

/**
 * Writes capabilities as XML, with the elements of WFS in the default namespace.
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
