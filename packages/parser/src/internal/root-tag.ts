/** What can be before the root element: a declaration, comments, instructions and a document type. */
const PROLOG =
  /^\uFEFF?(?:\s+|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE(?:[^>["']|"[^"]*"|'[^']*'|\[(?:[^\]"']|"[^"]*"|'[^']*')*\])*>)*/;

/** The start of an element, with its name. A value of an attribute can have a `>`. */
const START_TAG = /^<([^\s/>!?]+)((?:[^"'>]|"[^"]*"|'[^']*')*?)\/?>/;

/** The start tag of a document's root element, as a document without content. */
export interface RootTag {
  /** Its name, with the prefix that the document has. */
  readonly name: string;
  /** It alone, as an empty element. */
  readonly xml: string;
}

/** The root element of `xml` without what is in it, or `undefined` when there is none. */
export function rootTagOf(xml: string): RootTag | undefined {
  const start = PROLOG.exec(xml)?.[0].length ?? 0;
  const [, name, attributes = ""] = START_TAG.exec(xml.slice(start)) ?? [];
  return name === undefined ? undefined : { name, xml: `<${name}${attributes}/>` };
}
