import type { TransactionResponse } from "@wfs-ts/wfs20";

/**
 * The identifiers that a server gave to new features.
 *
 * @param response - The answer, from `parseTransactionResponse` of `@wfs-ts/parser`.
 * @param handle - The handle of an {@link insert}, to get only those of its features. GeoServer gives
 * several inserts of one type the handle of the first, so go by the order there.
 * @returns The identifiers, in the order of the answer.
 */
export function insertedIds(response: TransactionResponse, handle?: string): readonly string[] {
  return (response.InsertResults?.Feature ?? [])
    .filter((feature) => handle === undefined || feature.handle === handle)
    .flatMap(({ ResourceId }) => ResourceId.map(({ rid }) => rid));
}
