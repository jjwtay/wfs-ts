/** What is generated: a types module and a parser module for each version of WFS. */

import { WFS20_DEFAULTS } from "./damaged-documents.ts";

/** A schema to generate types and a parser from. */
export interface GenerateTarget {
  /** What `npm run generate` can be given to generate only this. */
  readonly name: string;
  /**
   * The URL of the schema, which is read from `schemas/`. See `downloaded-schemas.ts` for those that
   * are not there.
   */
  readonly schema: string;
  /** Where the types are written, relative to the repository root. */
  readonly types: string;
  /** The package that has the types. */
  readonly typesPackage: string;
  /** Where the parser is written, relative to the repository root. */
  readonly parser: string;
  /** The warnings of the schema that are accepted; see `warnings.ts`. */
  readonly knownWarnings: readonly string[];
  /** What is filled in for what a document lacks; see `damaged-documents.ts`. */
  readonly xmlDefaults: Readonly<Record<string, unknown>>;
}

/**
 * The types have the property and the geometry of these apart, and the property is written first,
 * which is the usual order.
 */
const ORDER_OF_OPERANDS = [
  "BinarySpatialOpType",
  "DistanceBufferType",
  "BBOXType",
  "BinaryTemporalOpType",
].map((type) => `complexType "${type}": the order of elements in a repeated choice is not kept`);

export const TARGETS: readonly GenerateTarget[] = [
  {
    name: "wfs20",
    schema: "http://schemas.opengis.net/wfs/2.0/wfs.xsd",
    types: "packages/wfs20/src/generated/wfs20.ts",
    typesPackage: "@wfs-ts/wfs20",
    parser: "packages/parser/src/generated/wfs20.xml.ts",
    knownWarnings: [
      ...ORDER_OF_OPERANDS,
      // What a server does by itself in a transaction. Its content is given as nodes.
      'complexType "NativeType": mixed content in an extension is not supported; text between child elements is not modelled',
      // OWS has it for other services. WFS does not use it.
      'complexType "DatasetDescriptionSummaryBaseType": the order of an element with more than one place in the content is not kept: "BoundingBox"',
    ],
    xmlDefaults: WFS20_DEFAULTS,
  },
];

/** The targets called `names`, or all of them when there are none. Throws on a name no target has. */
export function selectTargets(names: readonly string[]): readonly GenerateTarget[] {
  const all = TARGETS.map(({ name }) => name);
  const unknown = names.find((name) => !all.includes(name));
  if (unknown !== undefined) {
    throw new Error(`Unknown target "${unknown}": expected one of ${all.join(", ")}`);
  }
  return names.length === 0 ? TARGETS : TARGETS.filter(({ name }) => names.includes(name));
}
