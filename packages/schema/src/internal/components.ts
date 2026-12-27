import { clark, isGml, type Name, XSD } from "./names.js";
import type { SchemaNode } from "./schema-node.js";

type Table = ReadonlyMap<string, SchemaNode>;

/** What schemas have at their top, by name, and the names that were looked for in vain. */
export interface Components {
  readonly elements: Table;
  readonly types: Table;
  readonly groups: Table;
  readonly missing: Set<string>;
}

function tableOf(schemas: readonly SchemaNode[], ...kinds: readonly string[]): Table {
  const entries = schemas.flatMap(({ children, attributes: { targetNamespace } }) =>
    children.flatMap((node) => {
      const { name: local } = node.attributes;
      return local !== undefined && node.kind !== undefined && kinds.includes(node.kind)
        ? [[clark({ namespace: targetNamespace, local }), node] as const]
        : [];
    }),
  );
  // Of several with a name, as when a document is given twice, the last one is as good as the first.
  return new Map(entries);
}

export const componentsOf = (schemas: readonly SchemaNode[]): Components => ({
  elements: tableOf(schemas, "element"),
  types: tableOf(schemas, "complexType", "simpleType"),
  groups: tableOf(schemas, "group"),
  missing: new Set(),
});

/** The component called `name`. One that no document has is noted, unless GML or XML Schema has it. */
export function find(
  components: Components,
  table: "elements" | "types" | "groups",
  name: Name | undefined,
): SchemaNode | undefined {
  if (name === undefined || isGml(name.namespace) || name.namespace === XSD) {
    return undefined;
  }
  const key = clark(name);
  const found = components[table].get(key);
  if (found === undefined) {
    components.missing.add(key);
  }
  return found;
}
