/**
 * Public API entry point for @wfs-ts/transaction. Re-exports only.
 */
export { insert } from "./internal/insert.js";
export { insertedIds } from "./internal/inserted-ids.js";
export { remove } from "./internal/remove.js";
export { replace } from "./internal/replace.js";
export { transactionXml } from "./internal/transaction-xml.js";
export { update } from "./internal/update.js";
export type {
  Action,
  ActionOptions,
  FeatureOptions,
  TransactionXmlOptions,
  UpdateOptions,
} from "./types.js";
