import type { Field } from "@wfs-ts/schema";
import { createElement, type XmlElement, type XmlNode } from "@xmlez/adapter";
import type { Feature, Geometry } from "geojson";

import type { FeatureOptions } from "../types.js";
import { allFields, findField, GML } from "./find-field.js";
import { valueNodes } from "./value-nodes.js";

const XSI = "http://www.w3.org/2001/XMLSchema-instance";
const NAME = /^[\p{L}_][\p{L}\p{N}_.\-\u00B7]*$/u;

type Entry = readonly [name: string, value: unknown];

/** The name of a property's element, and the declarations that it needs in that of the feature. */
function elementName(
  name: string,
  field: Field | undefined,
  { typeName, namespace }: FeatureOptions,
): { readonly tag: string; readonly declared: Readonly<Record<string, string>> } {
  if (!NAME.test(name)) {
    throw new RangeError(`"${name}" cannot be the name of an element`);
  }
  const [, prefix] = /^(.+):/.exec(typeName) ?? [];
  if (field === undefined || field.namespace === namespace) {
    return { tag: prefix === undefined ? name : `${prefix}:${name}`, declared: {} };
  }
  if (field.namespace === undefined) {
    return { tag: name, declared: prefix === undefined ? { xmlns: "" } : {} };
  }
  if (field.namespace === GML) {
    return { tag: `gml:${name}`, declared: {} };
  }
  const other = prefix === "p" ? "q" : "p";
  return { tag: `${other}:${name}`, declared: { [`xmlns:${other}`]: field.namespace } };
}

/** The elements of a property: one for each value, and none when it has no value. */
function propertyElements([name, value]: Entry, options: FeatureOptions): readonly XmlElement[] {
  const field = findField(name, options.fields);
  const { tag, declared } = elementName(name, field, options);
  if (value === undefined || value === null) {
    return field?.required && field.nillable
      ? [createElement(tag, { ...declared, "xmlns:xsi": XSI, "xsi:nil": "true" }, [])]
      : [];
  }
  const elementOf = (nodes: readonly XmlNode[]): XmlElement => createElement(tag, declared, nodes);
  return Array.isArray(value)
    ? value.map((each: unknown) => elementOf(valueNodes(name, each, field, options)))
    : [elementOf(valueNodes(name, value, field, options))];
}

function geometryEntry(
  { geometry }: Feature<Geometry | null>,
  { geometryName, fields }: FeatureOptions,
): readonly Entry[] {
  if (geometry === null) {
    return [];
  }
  const name = geometryName ?? fields?.find(({ type }) => type === "geometry")?.name;
  if (name === undefined) {
    throw new RangeError("geometryName is needed for a feature that has a geometry");
  }
  return [[name, geometry]];
}

/** The entries in the order of `fields`, with those that have to say that they have no value. */
function inOrder(
  entries: readonly Entry[],
  fields: readonly Field[] | undefined,
): readonly Entry[] {
  if (fields === undefined) {
    return entries;
  }
  for (const [name] of entries) {
    findField(name, fields);
  }
  const values = new Map(entries);
  return allFields(fields).map(({ name }) => [name, values.get(name)] as const);
}

/** The element of `feature`, which has all of its namespaces declared. */
export function featureElement(
  feature: Feature<Geometry | null>,
  options: FeatureOptions,
): XmlElement {
  const { typeName, namespace, fields } = options;
  const [, prefix] = /^(.+):/.exec(typeName) ?? [];
  // `toGeoJson` of `@gml-ts/geojson` adds `@type`, which is not a property.
  const properties = Object.entries(feature.properties ?? {}).filter(
    ([name]) => !name.startsWith("@"),
  );
  const entries = inOrder([...properties, ...geometryEntry(feature, options)], fields);
  const id = String(feature.id ?? "");
  const attributes = {
    [prefix === undefined ? "xmlns" : `xmlns:${prefix}`]: namespace,
    "xmlns:gml": GML,
    // GML wants one. The adapter makes them unique.
    "gml:id": NAME.test(id) ? id : "feature",
  };
  return createElement(
    typeName,
    attributes,
    entries.flatMap((entry) => propertyElements(entry, options)),
  );
}
