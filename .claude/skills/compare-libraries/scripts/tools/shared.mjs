/** What the functions of several libraries have in common. */
import { GET_URL } from "../documents.mjs";

/** Thrown for what a library does not have. */
export class Missing extends Error {
  name = "Missing";
}
export const missing = (what) => {
  throw new Missing(what);
};
/** Thrown for what the caller has to do or know. */
export class ByHand extends Error {
  name = "ByHand";
}
export const byHand = (what) => {
  throw new ByHand(what);
};

export const NAMESPACE = "http://example.com/ex";

/** The number of a system: 4326. */
export const codeOf = (crs) => Number(/\d+$/.exec(crs)?.[0]);
/** Whether the axes of a system are north and then east, for those of the cases. */
export const isNorthFirst = (crs) => [4326, 3035].includes(codeOf(crs));

/** A URL with parameters, for a library that gives these apart, as a client of HTTP does it. */
export function withParameters(url, parameters) {
  const result = new URL(url);
  for (const [name, value] of Object.entries(parameters)) {
    result.searchParams.set(name, value);
  }
  return result.href;
}

/** The names of the types of XML Schema, in the words of the cases. */
const TYPES = {
  string: "string",
  long: "integer",
  int: "integer",
  integer: "integer",
  double: "number",
  decimal: "number",
  float: "number",
  boolean: "boolean",
  date: "date",
  dateTime: "dateTime",
};
export const typeOf = (name) => TYPES[name] ?? name;

export { GET_URL };
export const DOM_NAMES = ["DOMParser", "XMLSerializer", "Node", "Document", "Element"];
/** What libraries for browsers need. */
export async function useDom() {
  const { JSDOM } = await import("jsdom");
  const { window } = new JSDOM("");
  for (const name of DOM_NAMES) {
    globalThis[name] = window[name];
  }
  globalThis.document = window.document;
}

/** The special characters of a text for a pattern, with `\` before them. */
export const escapePattern = (text) => text.replaceAll(/[*?\\]/g, String.raw`\$&`);
