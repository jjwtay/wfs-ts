/**
 * What an XML document says, so that two that say the same are equal: the prefixes, the attributes with
 * their default values, identifiers of geometries, and the ways to write positions do not matter.
 */
import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";

const ELEMENT = 1;
const SHORT = new Map([
  ["http://www.opengis.net/wfs/2.0", "wfs"],
  ["http://www.opengis.net/fes/2.0", "fes"],
  ["http://www.opengis.net/gml/3.2", "gml"],
]);
/** What says nothing here: `name=value`, or a name for every value. */
const SILENT = new Set(
  "handle service version releaseAction=ALL releaseAction=SOME outputFormat inputFormat resultType=results startIndex=0 matchCase=true matchAction=Any action=replace srsDimension id schemaLocation nilReason".split(
    " ",
  ),
);
const GEOMETRY =
  /^gml:(?:Point|LineString|Curve|Polygon|Surface|Multi(?:Point|Curve|Surface|LineString|Polygon)|Envelope)$/;

export const parse = (xml) =>
  new DOMParser({ onError: onErrorStopParsing }).parseFromString(xml, "text/xml").documentElement;
export const childrenOf = (element) =>
  Array.from(element.childNodes).filter(({ nodeType }) => nodeType === ELEMENT);
const nameOf = ({ namespaceURI, localName }) =>
  `${SHORT.get(namespaceURI) ?? `{${namespaceURI ?? ""}}`}:${localName}`;

/** `EPSG:4326` for every way to write it, and `CRS:84` for the other order. */
export const crsOf = (name) =>
  /CRS.?84$/i.test(name) ? "CRS:84" : (name?.replace(/^.*?(\d+)$/, "EPSG:$1") ?? undefined);

const numbersOf = (element) =>
  element.textContent
    .trim()
    .split(/[\s,]+/)
    .map(Number);
/** The same list for both directions of a ring, which say nothing in GML and GeoJSON for a reader. */
const inOneDirection = (numbers) => {
  const pairs = numbers.flatMap((_, index) =>
    index % 2 === 0 ? [numbers.slice(index, index + 2)] : [],
  );
  const back = pairs.toReversed().flat();
  return String(back) < String(numbers) ? back : numbers;
};
/** The numbers of a geometry, in the order of the document, with a list for each ring or part. */
function positionsOf(element) {
  const children = childrenOf(element);
  if (children.length === 0) {
    return numbersOf(element);
  }
  const inner = children.map(positionsOf);
  if (element.localName === "LinearRing") {
    return [inOneDirection(inner.flat())];
  }
  // Each position on its own says the same as all in one list.
  return children.every(({ localName }) => localName === "pos") ? inner.flat() : inner;
}

/** The special characters of a pattern, written as `*`, `?` and `\`. */
function patternOf(element) {
  const wild = element.getAttribute("wildCard");
  const single = element.getAttribute("singleChar");
  const escape = element.getAttribute("escapeChar") || element.getAttribute("escape");
  const text = childrenOf(element)[1].textContent;
  let pattern = "";
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === escape) {
      index += 1;
      pattern += /[*?\\]/.test(text[index]) ? `\\${text[index]}` : text[index];
    } else if (text[index] === wild) {
      pattern += "*";
    } else if (text[index] === single) {
      pattern += "?";
    } else {
      pattern += /[*?\\]/.test(text[index]) ? `\\${text[index]}` : text[index];
    }
  }
  return pattern;
}

const timesOf = (element) =>
  childrenOf(element).length === 0
    ? [Date.parse(element.textContent.trim())]
    : childrenOf(element).flatMap(timesOf);

function attributesOf(element) {
  return Array.from(element.attributes)
    .filter(({ name, localName, value }) => {
      const isDeclaration = name === "xmlns" || name.startsWith("xmlns:");
      return (
        !isDeclaration &&
        !(localName === "typeNames" && nameOf(element) === "fes:Filter") &&
        !SILENT.has(localName) &&
        !SILENT.has(`${localName}=${value}`)
      );
    })
    .map(({ localName, value }) => [localName, localName === "srsName" ? crsOf(value) : value])
    .toSorted(([a], [b]) => (a < b ? -1 : 1));
}

export function meaningOf(element) {
  const name = nameOf(element);
  const attributes = attributesOf(element);
  if (GEOMETRY.test(name)) {
    return [name, attributes, positionsOf(element)];
  }
  if (name === "gml:TimePeriod" || name === "gml:TimeInstant") {
    return [name, [], timesOf(element)];
  }
  const children = childrenOf(element);
  if (name.endsWith(":ValueReference")) {
    // Servers find a property with and without its prefix.
    return [name, attributes, element.textContent.replace(/^\w+:/, "")];
  }
  if (name === "fes:PropertyIsLike") {
    const rest = attributes.filter(([key]) => key === "matchCase");
    return [name, rest, [meaningOf(children[0]), patternOf(element)]];
  }
  if (children.length === 0) {
    const text = element.textContent;
    return text === "" ? [name, attributes] : [name, attributes, text];
  }
  // Several identifiers are the same in `Or` and next to each other.
  const [only] = children;
  const isIds =
    name === "fes:Filter" &&
    nameOf(only) === "fes:Or" &&
    childrenOf(only).every((one) => nameOf(one) === "fes:ResourceId");
  return [name, attributes, ...(isIds ? childrenOf(only) : children).map(meaningOf)];
}

/** The meaning of `xml`, or only that of the first element with a name in it. */
export function read(xml, name) {
  const visit = (element) =>
    name === undefined || nameOf(element) === name
      ? element
      : childrenOf(element).reduce((found, child) => found ?? visit(child), undefined);
  const found = visit(parse(xml));
  if (found === undefined) {
    throw new Error(`there is no ${name} in ${xml.slice(0, 200)}`);
  }
  return meaningOf(found);
}
