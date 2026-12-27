import { createElement, createText, type XmlElement } from "@xmlez/adapter";

import type { Operand, Period, Predicate, TemporalOperator } from "../types.js";
import { GML } from "./geometry.js";
import { subjectOf, valueText } from "./operands.js";

const isMoment = (time: string | Date | Period): time is string | Date =>
  typeof time === "string" || time instanceof Date;

const position = (name: string, moment: string | Date): XmlElement =>
  createElement(`gml:${name}`, {}, [createText(valueText(moment))]);

function timeElement(time: string | Date | Period): XmlElement {
  const attributes = { "xmlns:gml": GML, "gml:id": "time" };
  return isMoment(time)
    ? createElement("gml:TimeInstant", attributes, [position("timePosition", time)])
    : createElement("gml:TimePeriod", attributes, [
        position("beginPosition", time.start),
        position("endPosition", time.end),
      ]);
}

/**
 * The time of a feature is in some way to another one: `After` it, for example. For a property that
 * has a text or a date, the comparisons such as {@link atLeast} work on more servers.
 *
 * @param operator - The way. It is read from the feature to `time`: with `"During"`, that of the feature
 * is in it, and `time` has to be a period.
 * @param subject - The name of the property that has the time of the feature.
 * @param time - A moment or a period. A `Date` is written in UTC, and a string as it is.
 * @returns The element of the operator.
 *
 * @example
 * ```ts
 * import { temporal } from "@wfs-ts/filter";
 *
 * temporal("During", "ex:time", { start: "2026-01-01T00:00:00Z", end: new Date() });
 * ```
 */
export function temporal(
  operator: TemporalOperator,
  subject: string | Operand,
  time: string | Date | Period,
): Predicate {
  return { kind: operator, expression: [subjectOf(subject)], content: [timeElement(time)] };
}
