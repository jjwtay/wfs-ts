import type { SchemaReference } from "../types.js";
import { isGml } from "./names.js";
import type { SchemaNode } from "./schema-node.js";

/** The other documents that `schemas` want, each once. */
export function referencesOf(schemas: readonly SchemaNode[]): readonly SchemaReference[] {
  const references = schemas.flatMap(({ children, attributes: { targetNamespace } }) =>
    children.flatMap(({ kind, attributes }): readonly SchemaReference[] => {
      const { schemaLocation: location } = attributes;
      if (location === undefined || !/^(?:import|include|redefine|override)$/.test(kind ?? "")) {
        return [];
      }
      const namespace = kind === "import" ? attributes["namespace"] : targetNamespace;
      return isGml(namespace) || namespace?.startsWith("http://www.w3.org/")
        ? []
        : [{ ...(namespace !== undefined && { namespace }), location }];
    }),
  );
  return [...new Map(references.map((each) => [JSON.stringify(each), each])).values()];
}
