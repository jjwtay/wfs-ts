import type { TransactionXmlOptions } from "../../src/index.js";
import { type Action, transactionXml } from "../../src/index.js";
import { adapter } from "./adapters.js";

/** The XML of `action`, without what is around it, declarations of namespaces and known prefixes. */
export function short(action: Action, options?: TransactionXmlOptions): string {
  return transactionXml([action], adapter, options)
    .replaceAll(/ xmlns(?::\w+)?="[^"]*"/g, "")
    .replaceAll(/(<\/?)(?:fes|gml|wfs):/g, "$1")
    .replace(/^<Transaction [^>]*>(.*)<\/Transaction>$/s, "$1");
}
