import type { XmlAdapter, XmlDocument } from "@xmlez/adapter";

/**
 * An adapter whose `parse` returns `document` whatever XML it is given. The generated parsers parse
 * the XML themselves; with this one, the XML that was parsed to look at its root element is not
 * parsed a second time.
 */
export function parsedAdapter(adapter: XmlAdapter, document: XmlDocument): XmlAdapter {
  return {
    parse: () => document,
    serialize: (serialized) => adapter.serialize(serialized),
  };
}
