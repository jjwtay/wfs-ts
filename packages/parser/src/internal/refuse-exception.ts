import { getTagName, type XmlAdapter, type XmlDocument } from "@xmlez/adapter";

import { parseException } from "./parse-exception.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { ServerExceptionError } from "./server-exception.js";

/** Whether an element called `tagName` is the root of exceptions, of any version. */
export const isException = (tagName: string): boolean =>
  /^(?:.*:)?(?:Service)?ExceptionReport$/.test(tagName);

/** Throws a `ServerExceptionError` when `document` has exceptions. */
function refuseException(document: XmlDocument, adapter: XmlAdapter): void {
  if (isException(getTagName(document[0]))) {
    throw new ServerExceptionError(parseException("", parsedAdapter(adapter, document)));
  }
}

/** Parses `xml` once, and gives an adapter for the generated parser that has it. */
export function answerAdapter(
  xml: string,
  adapter: XmlAdapter,
): { readonly document: XmlDocument; readonly parsed: XmlAdapter } {
  const document = adapter.parse(xml);
  refuseException(document, adapter);
  return { document, parsed: parsedAdapter(adapter, document) };
}
