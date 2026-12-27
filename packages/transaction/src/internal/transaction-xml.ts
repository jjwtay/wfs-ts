import { finishedAdapter } from "@wfs-ts/filter";
import { buildTransaction } from "@wfs-ts/parser";
import type { XmlAdapter } from "@xmlez/adapter";

import type { Action, TransactionXmlOptions } from "../types.js";

/**
 * Writes changes as a Transaction request, to send with `POST` and the content type `text/xml`.
 * `findOperation` of `@wfs-ts/parser` gives the URL to send it to, as `postUrl`, and
 * `parseTransactionResponse` reads the answer.
 *
 * @param actions - The changes, which the server makes in this order.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - See {@link TransactionXmlOptions}.
 * @returns The XML, without an XML declaration.
 * @throws `RangeError` when there are no actions, or when `namespaces` has a prefix that the request
 * uses itself, such as `wfs`.
 *
 * @example
 * ```ts
 * import { hasId } from "@wfs-ts/filter";
 * import { remove, transactionXml } from "@wfs-ts/transaction";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const body = transactionXml([remove("ex:roads", hasId("roads.12"))], domParserAdapter);
 * await fetch(postUrl, { method: "POST", headers: { "content-type": "text/xml" }, body });
 * ```
 */
export function transactionXml(
  actions: readonly Action[],
  adapter: XmlAdapter,
  { version = "2.0.0", namespaces }: TransactionXmlOptions = {},
): string {
  if (actions.length === 0) {
    throw new RangeError("a transaction needs at least one action");
  }
  return buildTransaction(
    { kind: "Transaction", service: "WFS", version, AbstractTransactionAction: actions },
    finishedAdapter(adapter, namespaces),
  );
}
