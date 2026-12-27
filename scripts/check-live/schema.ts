/** Compares the fields that a server announces with its capabilities and with its features. */
import { type FeatureType, type Field, parseFeatureTypes } from "@wfs-ts/schema";
import { saxAdapter } from "@xmlez/adapter-sax";

import type { Fields } from "./servers.ts";

type Tell = (problem: string) => unknown;

/** What GML gives to every feature, which is left out of the fields. */
const OF_ALL: readonly string[] = ["name", "description", "identifier", "boundedBy", "location"];

const localName = (name: string): string => name.replace(/^.*:/, "");

/** The feature types of the schema at `url`, with the documents that it refers to itself. */
async function allTypes(
  url: string,
  get: (url: string) => Promise<string>,
  tell: Tell,
): Promise<readonly FeatureType[]> {
  const xml = await get(url);
  const { references } = parseFeatureTypes(xml, saxAdapter);
  const others = await Promise.all(
    references.map(({ location }) => get(new URL(location, url).href)),
  );
  const { featureTypes, missing } = parseFeatureTypes([xml, ...others], saxAdapter);
  if (missing.length > 0) {
    tell(`the schemas do not have ${missing.join(", ")}`);
  }
  return featureTypes;
}

/** Checks that every type of the capabilities has fields, all of them with a type that is known. */
export async function checkTypes(
  typeNames: readonly string[],
  url: string,
  get: (url: string) => Promise<string>,
  tell: Tell,
): Promise<void> {
  const types = new Map((await allTypes(url, get, tell)).map((type) => [type.name, type]));
  for (const typeName of typeNames) {
    const { fields = [] } = types.get(localName(typeName)) ?? {};
    const unknown = fields.filter(({ type }) => type === "unknown").map(({ name }) => name);
    if (fields.length === 0 || unknown.length > 0) {
      tell(`${typeName} has ${fields.length} fields, not known are: ${unknown.join(", ")}`);
    }
  }
}

/** Checks the types of the fields that the filters use, and that the schema has all of `properties`. */
export function checkFields(
  xml: string,
  typeName: string,
  { geometry, text, number, time }: Fields,
  properties: readonly string[],
  tell: Tell,
): void {
  const { featureTypes } = parseFeatureTypes(xml, saxAdapter);
  const type = featureTypes.find(({ name }) => name === localName(typeName));
  const fields = new Map((type?.fields ?? []).map((field) => [field.name, field]));
  const expected: readonly (readonly [string | undefined, readonly Field["type"][]])[] = [
    [geometry, ["geometry"]],
    [text[0], ["string"]],
    [number[0], ["integer", "number"]],
    [time, ["dateTime"]],
  ];
  for (const [name, kinds] of expected) {
    const kind = fields.get(name ?? "")?.type;
    if (name !== undefined && (kind === undefined || !kinds.includes(kind))) {
      tell(`${name} is ${kind}, and not ${kinds.join(" or ")}`);
    }
  }
  // `@gml-ts/geojson` adds `@type`, which is not a property of the feature.
  const others = properties.filter(
    (name) => !name.startsWith("@") && !fields.has(localName(name)) && !OF_ALL.includes(name),
  );
  if (properties.length === 0 || others.length > 0) {
    tell(`of ${properties.length} properties, the schema does not have: ${others.join(", ")}`);
  }
}
