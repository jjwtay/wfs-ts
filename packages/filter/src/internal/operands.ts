import type { Function as FesFunction, Literal, ValueReference } from "@wfs-ts/wfs20";
import { createText } from "@xmlez/adapter";

import type { Operand, Value } from "../types.js";

/** `value` as XML Schema writes it. */
export function valueText(value: Value): string {
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new RangeError(`A value has to be a finite number, got ${value}`);
  }
  return value instanceof Date ? value.toISOString() : String(value);
}

function literal(value: Value): Literal {
  const text = valueText(value);
  return { kind: "Literal", ...(text === "" ? {} : { content: [createText(text)] }) };
}

const isValue = (operand: Operand | Value): operand is Value =>
  typeof operand !== "object" || operand instanceof Date;

/** `operand`, with a value as a literal. */
export const operandOf = (operand: Operand | Value): Operand =>
  isValue(operand) ? literal(operand) : operand;

/** `operand`, with a string as the name of a property. */
export const subjectOf = (operand: string | Operand): Operand =>
  typeof operand === "string" ? property(operand) : operand;

/**
 * A property, for where a string would be a value: to compare two properties, or for {@link call}.
 *
 * @param name - The name of the property, or a path of XPath.
 * @returns The `<ValueReference>`.
 *
 * @example
 * ```ts
 * import { lessThan, property } from "@wfs-ts/filter";
 *
 * lessThan("ex:width", property("ex:length"));
 * ```
 */
export function property(name: string): ValueReference {
  return { kind: "ValueReference", value: name };
}

/**
 * What a function of the server gives. Its capabilities list the functions that it has. It can be
 * compared, and one that gives true or false is a predicate itself.
 *
 * @param name - The name of the function.
 * @param parameters - Its arguments. A string is a value: use {@link property} for a property.
 * @returns The `<Function>`.
 *
 * @example
 * ```ts
 * import { call, greaterThan, property } from "@wfs-ts/filter";
 *
 * greaterThan(call("area", property("ex:geom")), 1000);
 * ```
 */
export function call(name: string, ...parameters: readonly (Operand | Value)[]): FesFunction {
  return { kind: "Function", name, expression: parameters.map(operandOf) };
}
