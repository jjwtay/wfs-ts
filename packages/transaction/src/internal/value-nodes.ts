import { geometryElement, type GeometryOptions } from "@wfs-ts/filter";
import type { Field } from "@wfs-ts/schema";
import { createText, type XmlNode } from "@xmlez/adapter";

import { fitting, isGeometry } from "./geometry.js";

function dateText(date: Date, field: Field | undefined): string {
  const text = date.toISOString();
  if (field?.type === "date") {
    return text.slice(0, 10);
  }
  return field?.type === "time" ? text.slice(11) : text;
}

function valueText(name: string, value: unknown, field: Field | undefined): string {
  if (value instanceof Date) {
    return dateText(value, field);
  }
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new RangeError(`${name} has to be a finite number, got ${value}`);
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  throw new TypeError(
    `${name} has to be a string, number, boolean, Date or geometry of GeoJSON, for one value`,
  );
}

/** What is in the element of the property `name` for `value`: text, or GML. */
export function valueNodes(
  name: string,
  value: unknown,
  field: Field | undefined,
  { srsName, axisOrder }: GeometryOptions,
): readonly XmlNode[] {
  if (typeof value === "object" && value !== null && isGeometry(value)) {
    const options = { ...(srsName && { srsName }), ...(axisOrder && { axisOrder }) };
    return [geometryElement(fitting(value, field), options)];
  }
  const text = valueText(name, value, field);
  return text === "" ? [] : [createText(text)];
}
