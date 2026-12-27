import { type Components, find } from "./components.js";
import type { Name } from "./names.js";
import { childOf, reference, type SchemaNode } from "./schema-node.js";

/** The elements that `element` can be in place of, itself first. */
export function substituted(
  components: Components,
  element: SchemaNode,
  seen: readonly SchemaNode[] = [],
): readonly SchemaNode[] {
  if (seen.includes(element)) {
    return seen;
  }
  const now = [...seen, element];
  const head = find(components, "elements", reference(element, "substitutionGroup"));
  return head === undefined ? now : substituted(components, head, now);
}

/** The type of `element`: its name, or its definition. Without one, it is that of what it replaces. */
export function elementType(
  components: Components,
  element: SchemaNode,
): Name | SchemaNode | undefined {
  for (const each of substituted(components, element)) {
    const type = reference(each, "type") ?? childOf(each, "simpleType", "complexType");
    if (type !== undefined) {
      return type;
    }
  }
  return undefined;
}
