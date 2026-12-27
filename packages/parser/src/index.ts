/**
 * Public API entry point for @wfs-ts/parser. Re-exports only.
 */
export { buildFilter, buildGetFeature, buildTransaction } from "./internal/build-requests.js";
export { buildCapabilities, parseCapabilities } from "./internal/capabilities.js";
export { findOperation } from "./internal/find-operation.js";
export { parseException } from "./internal/parse-exception.js";
export { parseResultInfo } from "./internal/result-info.js";
export { ServerExceptionError } from "./internal/server-exception.js";
export { parseStoredQueries, parseStoredQueryDescriptions } from "./internal/stored-queries.js";
export { parseTransactionResponse } from "./internal/transaction-response.js";
export { UnsupportedVersionError } from "./internal/unsupported-version.js";
export type { Operation, OperationName, ParseOptions, ResultInfo } from "./types.js";
