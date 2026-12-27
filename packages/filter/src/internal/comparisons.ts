import type {
  BinaryComparisonOpType,
  PropertyIsBetween,
  PropertyIsEqualTo,
  PropertyIsGreaterThan,
  PropertyIsGreaterThanOrEqualTo,
  PropertyIsLessThan,
  PropertyIsLessThanOrEqualTo,
  PropertyIsNil,
  PropertyIsNotEqualTo,
  PropertyIsNull,
} from "@wfs-ts/wfs20";

import type { ComparisonOptions, Operand, Value } from "../types.js";
import { operandOf, subjectOf } from "./operands.js";

function comparison(
  subject: string | Operand,
  value: Value | Operand,
  { matchCase }: ComparisonOptions = {},
): BinaryComparisonOpType {
  return {
    ...(matchCase === undefined ? {} : { matchCase }),
    expression: [subjectOf(subject), operandOf(value)],
  };
}

/**
 * A property has a value.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param value - The value. Use {@link property} for that of another property.
 * @param options - See {@link ComparisonOptions}.
 * @returns The `<PropertyIsEqualTo>`.
 */
export function equalTo(
  subject: string | Operand,
  value: Value | Operand,
  options?: ComparisonOptions,
): PropertyIsEqualTo {
  return { kind: "PropertyIsEqualTo", ...comparison(subject, value, options) };
}

/**
 * A property has another value. Servers can leave out features without any.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param value - The value. Use {@link property} for that of another property.
 * @param options - See {@link ComparisonOptions}.
 * @returns The `<PropertyIsNotEqualTo>`.
 */
export function notEqualTo(
  subject: string | Operand,
  value: Value | Operand,
  options?: ComparisonOptions,
): PropertyIsNotEqualTo {
  return { kind: "PropertyIsNotEqualTo", ...comparison(subject, value, options) };
}

/**
 * A property is less than a value.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param value - The value. Use {@link property} for that of another property.
 * @param options - See {@link ComparisonOptions}.
 * @returns The `<PropertyIsLessThan>`.
 */
export function lessThan(
  subject: string | Operand,
  value: Value | Operand,
  options?: ComparisonOptions,
): PropertyIsLessThan {
  return { kind: "PropertyIsLessThan", ...comparison(subject, value, options) };
}

/**
 * A property is a value or less.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param value - The value. Use {@link property} for that of another property.
 * @param options - See {@link ComparisonOptions}.
 * @returns The `<PropertyIsLessThanOrEqualTo>`.
 */
export function atMost(
  subject: string | Operand,
  value: Value | Operand,
  options?: ComparisonOptions,
): PropertyIsLessThanOrEqualTo {
  return { kind: "PropertyIsLessThanOrEqualTo", ...comparison(subject, value, options) };
}

/**
 * A property is greater than a value.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param value - The value. Use {@link property} for that of another property.
 * @param options - See {@link ComparisonOptions}.
 * @returns The `<PropertyIsGreaterThan>`.
 */
export function greaterThan(
  subject: string | Operand,
  value: Value | Operand,
  options?: ComparisonOptions,
): PropertyIsGreaterThan {
  return { kind: "PropertyIsGreaterThan", ...comparison(subject, value, options) };
}

/**
 * A property is a value or greater.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param value - The value. Use {@link property} for that of another property.
 * @param options - See {@link ComparisonOptions}.
 * @returns The `<PropertyIsGreaterThanOrEqualTo>`.
 */
export function atLeast(
  subject: string | Operand,
  value: Value | Operand,
  options?: ComparisonOptions,
): PropertyIsGreaterThanOrEqualTo {
  return { kind: "PropertyIsGreaterThanOrEqualTo", ...comparison(subject, value, options) };
}

/**
 * A property is in a range, with both of its ends.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param lower - The lowest value.
 * @param upper - The highest value.
 * @returns The `<PropertyIsBetween>`.
 */
export function between(
  subject: string | Operand,
  lower: Value | Operand,
  upper: Value | Operand,
): PropertyIsBetween {
  return {
    kind: "PropertyIsBetween",
    expression: subjectOf(subject),
    LowerBoundary: { expression: operandOf(lower) },
    UpperBoundary: { expression: operandOf(upper) },
  };
}

/**
 * A feature does not have a property.
 *
 * @param subject - The name of the property.
 * @returns The `<PropertyIsNull>`.
 */
export function isNull(subject: string | Operand): PropertyIsNull {
  return { kind: "PropertyIsNull", expression: subjectOf(subject) };
}

/**
 * A feature has a property that says it has no value, with `xsi:nil`.
 *
 * @param subject - The name of the property.
 * @returns The `<PropertyIsNil>`.
 */
export function isNil(subject: string | Operand): PropertyIsNil {
  return { kind: "PropertyIsNil", expression: subjectOf(subject) };
}
