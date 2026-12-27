import { filterXml, type FilterXmlOptions, type Predicate } from "../../src/index.js";
import { adapter } from "./adapters.js";

/** The XML of `predicate` without the element around it and the prefixes, to read it easily. */
export function short(predicate: Predicate, options?: FilterXmlOptions): string {
  return filterXml(predicate, adapter, options)
    .replaceAll(/ xmlns(?::\w+)?="[^"]*"/g, "")
    .replaceAll(/(<\/?)(?:fes|gml):/g, "$1")
    .replace(/^<Filter>(.*)<\/Filter>$/s, "$1");
}
