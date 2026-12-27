import type { TransactionResponse } from "@wfs-ts/wfs20";
import type { XmlAdapter } from "@xmlez/adapter";

import { parseTransactionResponse as readResponse } from "../generated/wfs20.xml.js";
import type { ParseOptions } from "../types.js";
import { readOptions } from "./read-options.js";
import { answerAdapter } from "./refuse-exception.js";

/**
 * Parses the answer to a Transaction: how many features were changed, and the identifiers of new ones.
 *
 * @param xml - The `<TransactionResponse>` document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The answer.
 * @throws {@link ServerExceptionError} when it is an exception, as when the server refuses the changes;
 * `XmlDataError` from `@xmlez/adapter` when it is another document; and what the adapter throws when
 * `xml` is not well-formed.
 */
export function parseTransactionResponse(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): TransactionResponse {
  const { parsed } = answerAdapter(xml, adapter);
  return readResponse(xml, parsed, readOptions(options));
}
