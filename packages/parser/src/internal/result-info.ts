import { getAttributes, type XmlAdapter, XmlDataError } from "@xmlez/adapter";

import type { ResultInfo } from "../types.js";
import { isException, answerAdapter } from "./refuse-exception.js";
import { rootTagOf } from "./root-tag.js";

const NAMESPACE = "http://www.opengis.net/wfs/2.0";

/** A count, or `undefined` for `unknown` and all else that is none. */
const countOf = (text = ""): number | undefined => (/^\d+$/.test(text) ? Number(text) : undefined);

/** Whether an element called `name` with `attributes` is a collection of features of WFS 2.0. */
function isCollection(name: string, attributes: Readonly<Record<string, string>>): boolean {
  const [local = "", prefix] = name.split(":").toReversed();
  const namespace = attributes[prefix === undefined ? "xmlns" : `xmlns:${prefix}`];
  return local === "FeatureCollection" && namespace === NAMESPACE;
}

/**
 * Reads what an answer to GetFeature says about itself: how many features there are, and how many of
 * them it has. Only the start of the document is parsed, so this takes no time for a large one.
 * `@gml-ts/parser` reads the features.
 *
 * @param xml - The `<FeatureCollection>` document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The counts and links that the document has; see {@link ResultInfo}.
 * @throws {@link ServerExceptionError} when it is an exception, with what the server says;
 * `XmlDataError` from `@xmlez/adapter` when it is another document. The stored query that gives a
 * feature by its identifier has such an answer: the feature alone.
 *
 * @example
 * ```ts
 * import { parseResultInfo } from "@wfs-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const { matched, returned } = parseResultInfo(xml, domParserAdapter);
 * console.log(`${returned} of ${matched ?? "an unknown number"}`);
 * ```
 */
export function parseResultInfo(xml: string, adapter: XmlAdapter): ResultInfo {
  const root = rootTagOf(xml);
  if (root === undefined) {
    throw new XmlDataError("/", "expected the start of an XML document");
  }
  if (isException(root.name)) {
    answerAdapter(xml, adapter);
  }
  const attributes = getAttributes(adapter.parse(root.xml)[0]);
  if (!isCollection(root.name, attributes)) {
    throw new XmlDataError(`/${root.name}`, "expected a FeatureCollection of WFS 2.0");
  }
  const { timeStamp, numberMatched, numberReturned, next, previous } = attributes;
  const [matched, returned] = [countOf(numberMatched), countOf(numberReturned)];
  return {
    ...(timeStamp === undefined ? {} : { timeStamp }),
    ...(matched === undefined ? {} : { matched }),
    ...(returned === undefined ? {} : { returned }),
    ...(next === undefined ? {} : { next }),
    ...(previous === undefined ? {} : { previous }),
  };
}
