import { parseException, ServerExceptionError } from "@wfs-ts/parser";
import { getTagName, type XmlAdapter, XmlDataError } from "@xmlez/adapter";

import type { FeatureTypes } from "../types.js";
import { componentsOf } from "./components.js";
import { featureTypesOf } from "./feature-types.js";
import { referencesOf } from "./references.js";
import { type SchemaNode, schemaNode } from "./schema-node.js";

function parseSchema(xml: string, adapter: XmlAdapter): SchemaNode {
  const [root] = adapter.parse(xml);
  const name = getTagName(root);
  if (/^(?:.*:)?(?:Service)?ExceptionReport$/.test(name)) {
    throw new ServerExceptionError(parseException(xml, adapter));
  }
  const schema = schemaNode(root);
  if (schema.kind !== "schema") {
    throw new XmlDataError(`/${name}`, "expected a schema of XML Schema");
  }
  return schema;
}

/**
 * Reads the feature types of the answer to DescribeFeatureType, and the fields that they have. It
 * reads the schemas that servers write, and does not check them.
 *
 * An answer can want other documents: that of GeoServer has nothing but references to them when it is
 * asked for types of more than one namespace. When there is something in `missing`, or no feature type,
 * get the `references` and parse all of the documents together.
 *
 * @param xml - The schema, or several ones that belong together.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The feature types, and what is not in the documents; see {@link FeatureTypes}.
 * @throws `ServerExceptionError` of `@wfs-ts/parser` when it is an exception, with what the server says;
 * `XmlDataError` from `@xmlez/adapter` when it is another document.
 *
 * @example
 * ```ts
 * import { parseFeatureTypes } from "@wfs-ts/schema";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const { featureTypes } = parseFeatureTypes(xml, domParserAdapter);
 * for (const { name, type } of featureTypes[0]?.fields ?? []) {
 *   console.log(name, type); // "lanes" "integer"
 * }
 * ```
 */
export function parseFeatureTypes(
  xml: string | readonly string[],
  adapter: XmlAdapter,
): FeatureTypes {
  const documents = typeof xml === "string" ? [xml] : xml;
  const schemas = documents.map((document) => parseSchema(document, adapter));
  const components = componentsOf(schemas);
  const featureTypes = featureTypesOf(components);
  return {
    featureTypes,
    references: referencesOf(schemas),
    missing: [...components.missing],
  };
}
