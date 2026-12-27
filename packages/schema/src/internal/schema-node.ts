import {
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  TEXT_KEY,
  type XmlElement,
  type XmlNode,
} from "@xmlez/adapter";

import { type Name, XSD } from "./names.js";

/** The namespace of each prefix. That of names without one has the key `""`. */
type Scope = Readonly<Record<string, string>>;

/** An element of a schema, whose names have their namespace. */
export interface SchemaNode {
  /** Its name without a prefix, or `undefined` when it is not of XML Schema. */
  readonly kind: string | undefined;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly SchemaNode[];
  /** All text in it. */
  readonly text: string;
  /** The `<schema>` that it is in. */
  readonly schema: Readonly<Record<string, string>>;
  readonly scope: Scope;
}

function scopeOf(attributes: Readonly<Record<string, string>>, outer: Scope): Scope {
  const declared = Object.entries(attributes).flatMap(([name, value]) => {
    const declaration = /^xmlns(?::(.+))?$/.exec(name);
    return declaration === null ? [] : [[declaration[1] ?? "", value] as const];
  });
  return declared.length === 0 ? outer : { ...outer, ...Object.fromEntries(declared) };
}

/** The name that `text` is in `scope`. */
function nameIn(text: string, scope: Scope): Name {
  const [local = "", prefix = ""] = text.trim().split(":").toReversed();
  return { local, namespace: scope[prefix] || undefined };
}

const textOf = (node: XmlNode): string =>
  isXmlText(node) ? String(node[TEXT_KEY]) : getChildren(node).map(textOf).join("");

/** `element` and all in it. */
export function schemaNode(
  element: XmlElement,
  outer: Scope = {},
  schema: Readonly<Record<string, string>> = getAttributes(element),
): SchemaNode {
  const attributes = getAttributes(element);
  const scope = scopeOf(attributes, outer);
  const { local, namespace } = nameIn(getTagName(element), scope);
  return {
    kind: namespace === XSD ? local : undefined,
    attributes,
    children: getChildren(element).flatMap((child) =>
      isXmlText(child) ? [] : [schemaNode(child, scope, schema)],
    ),
    text: textOf(element),
    schema,
    scope,
  };
}

/** The name that the attribute `attribute` of `node` has. */
export function reference(node: SchemaNode, attribute: string): Name | undefined {
  const text = node.attributes[attribute];
  return text === undefined ? undefined : nameIn(text, node.scope);
}

/** The first child of `node` that is one of `kinds`. */
export const childOf = (node: SchemaNode, ...kinds: readonly string[]): SchemaNode | undefined =>
  node.children.find(({ kind }) => kind !== undefined && kinds.includes(kind));

/** What is written about `node`. */
export function descriptionOf(node: SchemaNode): { readonly description?: string } {
  const annotation = childOf(node, "annotation");
  const description = annotation && childOf(annotation, "documentation")?.text.trim();
  return description ? { description } : {};
}
