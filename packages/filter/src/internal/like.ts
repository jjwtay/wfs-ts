import type { PropertyIsLike } from "@wfs-ts/wfs20";

import type { ComparisonOptions, Operand } from "../types.js";
import { operandOf, subjectOf } from "./operands.js";

const [WILD_CARD, SINGLE_CHAR, ESCAPE_CHAR] = ["*", "?", "\\"] as const;

/**
 * A text property fits a pattern, in which `*` is any text, and `?` one character.
 *
 * @param subject - The name of the property, or an operand such as that of {@link call}.
 * @param pattern - The pattern. Use {@link likeText} for the text of a user in it.
 * @param options - See {@link ComparisonOptions}.
 * @returns The `<PropertyIsLike>`.
 *
 * @example
 * ```ts
 * import { like, likeText } from "@wfs-ts/filter";
 *
 * like("ex:name", `${likeText(input)}*`, { matchCase: false }); // starts with the input
 * ```
 */
export function like(
  subject: string | Operand,
  pattern: string,
  { matchCase }: ComparisonOptions = {},
): PropertyIsLike {
  return {
    kind: "PropertyIsLike",
    wildCard: WILD_CARD,
    singleChar: SINGLE_CHAR,
    escapeChar: ESCAPE_CHAR,
    ...(matchCase === undefined ? {} : { matchCase }),
    expression: [subjectOf(subject), operandOf(pattern)],
  };
}

/**
 * Text for a pattern of {@link like}, in which `*`, `?` and `\` are only themselves.
 *
 * @param text - Any text.
 * @returns The text, with these characters escaped.
 */
export function likeText(text: string): string {
  return text.replaceAll(/[*?\\]/g, (character) => `${ESCAPE_CHAR}${character}`);
}
