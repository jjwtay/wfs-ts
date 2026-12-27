import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlAdapter,
  type XmlElement,
} from "@xmlez/adapter";

/** `element` with every `gml:id` that `seen` has already, or that comes twice, made another one. */
function withUniqueIds(element: XmlElement, seen: Set<string>): XmlElement {
  const { "gml:id": id, ...attributes } = getAttributes(element);
  let unique = id;
  for (let number = 2; unique !== undefined && seen.has(unique); number++) {
    unique = `${id}.${number}`;
  }
  if (unique !== undefined) {
    seen.add(unique);
  }
  return createElement(
    getTagName(element),
    unique === undefined ? attributes : { ...attributes, "gml:id": unique },
    getChildren(element).map((node) => (isXmlText(node) ? node : withUniqueIds(node, seen))),
  );
}

/** All that `element` and those in it have before a colon: the prefixes of names, and more. */
function prefixesIn(element: XmlElement): readonly string[] {
  const texts = [getTagName(element), ...Object.entries(getAttributes(element)).flat()];
  return [
    ...texts.flatMap((text) => /^([^:]+):/.exec(text)?.[1] ?? []),
    ...getChildren(element).flatMap((node) => (isXmlText(node) ? [] : prefixesIn(node))),
  ];
}

/** The attributes of `root` without the declarations of prefixes that are not used. */
function usedAttributes(root: XmlElement): Readonly<Record<string, string>> {
  const used = new Set(prefixesIn(root));
  return Object.fromEntries(
    Object.entries(getAttributes(root)).filter(
      ([name]) => !name.startsWith("xmlns:") || used.has(name.slice("xmlns:".length)),
    ),
  );
}

function namespaceAttributes(
  root: XmlElement,
  namespaces: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  const own = usedAttributes(root);
  const added = Object.entries(namespaces).map(
    ([prefix, namespace]) => [`xmlns:${prefix}`, namespace] as const,
  );
  const taken = added.find(([name, namespace]) => (own[name] ?? namespace) !== namespace);
  if (taken !== undefined) {
    throw new RangeError(`namespaces cannot have "${taken[0].slice(6)}", which is used already`);
  }
  return { ...own, ...Object.fromEntries(added) };
}

/**
 * An adapter that finishes a document before it is written. It declares `namespaces` on the root
 * element, leaves out the declarations that are not used, and gives every geometry and time an identifier of its own: each is made alone, and GML
 * wants them to be unique in a document.
 *
 * It is for requests that you write yourself, with a function such as `buildTransaction` of
 * `@wfs-ts/parser`.
 *
 * @param adapter - The adapter that writes the document.
 * @param namespaces - The namespace of each prefix to declare.
 * @returns The adapter. When it writes, it throws a `RangeError` for a prefix that is used already.
 */
export function finishedAdapter(
  adapter: XmlAdapter,
  namespaces: Readonly<Record<string, string>> = {},
): XmlAdapter {
  return {
    parse: (xml) => adapter.parse(xml),
    serialize([root]) {
      const attributes = namespaceAttributes(root, namespaces);
      const declared = createElement(getTagName(root), attributes, getChildren(root));
      return adapter.serialize([withUniqueIds(declared, new Set())]);
    },
  };
}
