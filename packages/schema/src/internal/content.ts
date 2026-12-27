import { type Components, find } from "./components.js";
import { type Content, knownContent } from "./known-types.js";
import type { Name } from "./names.js";
import { childOf, reference, type SchemaNode } from "./schema-node.js";

const UNKNOWN: Content = { type: "unknown" };

/** `content` with what a restriction of it has. */
function restricted(content: Content, restriction: SchemaNode): Content {
  if (content.type === "geometry" || content.type === "complex" || content.type === "unknown") {
    return content;
  }
  const facets = (name: string): readonly string[] =>
    restriction.children.flatMap(({ kind, attributes: { value } }) =>
      kind === name && value !== undefined ? [value] : [],
    );
  const [values, [length]] = [facets("enumeration"), facets("maxLength")];
  return {
    ...content,
    ...(values.length > 0 && { values }),
    ...(length !== undefined && { maxLength: Number(length) }),
  };
}

function simpleContent(
  components: Components,
  definition: SchemaNode,
  seen: readonly SchemaNode[],
): Content {
  const derived = childOf(definition, "restriction", "extension");
  if (derived === undefined) {
    // A list or a union.
    return { type: "string" };
  }
  const base = reference(derived, "base");
  const inner = childOf(derived, "simpleType");
  const content =
    base === undefined
      ? inner && definitionContent(components, inner, seen)
      : namedContent(components, base, seen);
  return restricted(content ?? UNKNOWN, derived);
}

function definitionContent(
  components: Components,
  definition: SchemaNode,
  seen: readonly SchemaNode[],
): Content {
  if (seen.includes(definition)) {
    return UNKNOWN;
  }
  const now = [...seen, definition];
  const simple =
    definition.kind === "simpleType" ? definition : childOf(definition, "simpleContent");
  if (simple !== undefined) {
    return simpleContent(components, simple, now);
  }
  const complex = childOf(definition, "complexContent");
  const derived = complex && childOf(complex, "extension", "restriction");
  const base = derived && reference(derived, "base");
  const content = base && namedContent(components, base, now);
  return content?.type === "geometry" ? content : { type: "complex" };
}

function namedContent(components: Components, name: Name, seen: readonly SchemaNode[]): Content {
  const known = knownContent(name);
  if (known !== undefined) {
    return known;
  }
  const definition = find(components, "types", name);
  return definition === undefined ? UNKNOWN : definitionContent(components, definition, seen);
}

/** What `type` is: the name of a type, or its definition. */
export function contentOf(components: Components, type: Name | SchemaNode | undefined): Content {
  if (type === undefined) {
    return UNKNOWN;
  }
  return "local" in type
    ? namedContent(components, type, [])
    : definitionContent(components, type, []);
}
