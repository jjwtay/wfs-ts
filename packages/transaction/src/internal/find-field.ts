import type { Field } from "@wfs-ts/schema";

/** The field called `name`, when there are `fields`, of which it has to be one. */
export function findField(name: string, fields: readonly Field[] | undefined): Field | undefined {
  const field = fields?.find((each) => each.name === name);
  if (fields !== undefined && field === undefined) {
    throw new RangeError(`the feature type has no property ${name}`);
  }
  return field;
}
