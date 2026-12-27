import type { Field } from "@wfs-ts/schema";

export const GML = "http://www.opengis.net/gml/3.2";

/**
 * The texts that GML gives to every feature, in its order. They are not in the `fields`, and GeoServer uses
 * them for columns that are called so.
 */
const COMMON_FIELDS: readonly Field[] = ["description", "name"].map((name) => ({
  name,
  namespace: GML,
  type: "string",
  required: false,
  many: name === "name",
  nillable: false,
}));

/** `fields` after those that every feature has. One of `fields` with the same name is used instead. */
export const allFields = (fields: readonly Field[]): readonly Field[] => [
  ...COMMON_FIELDS.filter(({ name }) => fields.every((field) => field.name !== name)),
  ...fields,
];

/** The field called `name`, when there are `fields`, of which it has to be one. */
export function findField(name: string, fields: readonly Field[] | undefined): Field | undefined {
  const field = fields && allFields(fields).find((each) => each.name === name);
  if (fields !== undefined && field === undefined) {
    throw new RangeError(`the feature type has no property ${name}`);
  }
  return field;
}
