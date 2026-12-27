import type { DCP, DomainType, HTTPGet, HTTPPost, WFSCapabilities } from "@wfs-ts/wfs20";

import type { Operation, OperationName } from "../types.js";

/** The values of the parameter for the format, whose name servers write as `outputFormat`. */
function formatsIn(parameters: readonly DomainType[] = []): readonly string[] | undefined {
  const parameter = parameters.find(({ name }) => name.toLowerCase() === "outputformat");
  return parameter?.AllowedValues?.items.flatMap((item) =>
    item.kind === "Value" ? [item.value] : [],
  );
}

/** The first URL for `kind`. */
function urlOf(platforms: readonly DCP[], kind: (HTTPGet | HTTPPost)["kind"]): string | undefined {
  return platforms
    .flatMap(({ HTTP }) => HTTP?.items ?? [])
    .find((method) => method.kind === kind && method.href !== undefined)?.href;
}

/**
 * Finds where a server takes an operation, and the formats that it can answer with.
 *
 * @param capabilities - The capabilities, as {@link parseCapabilities} gives them.
 * @param name - The name of the operation, such as `"GetFeature"`.
 * @returns The first URL for `GET` and for `POST`, and the formats; or `undefined` when the server
 * does not have the operation.
 *
 * @example
 * ```ts
 * import { findOperation } from "@wfs-ts/parser";
 *
 * const operation = findOperation(capabilities, "GetFeature");
 * operation?.getUrl; // "https://example.com/wfs?", for getFeatureUrl of @wfs-ts/request
 * operation?.formats; // ["application/gml+xml; version=3.2", "application/json"]
 * ```
 */
export function findOperation(
  capabilities: WFSCapabilities,
  name: OperationName,
): Operation | undefined {
  const { OperationsMetadata: metadata } = capabilities;
  const operation = metadata?.Operation.find((candidate) => candidate.name === name);
  if (operation === undefined) {
    return undefined;
  }
  const getUrl = urlOf(operation.DCP, "Get");
  const postUrl = urlOf(operation.DCP, "Post");
  return {
    ...(getUrl === undefined ? {} : { getUrl }),
    ...(postUrl === undefined ? {} : { postUrl }),
    formats: formatsIn(operation.Parameter) ?? formatsIn(metadata?.Parameter) ?? [],
  };
}
