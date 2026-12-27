import type { PageOptions } from "../types.js";
import { whole } from "./checks.js";
import { encoded, type Query } from "./url.js";

const numberText = (name: string, value: number | undefined): string | undefined =>
  value === undefined ? undefined : encoded(whole(name, value, 0));

/** The parameters that say which part of the features to give. */
export function pageQuery({ count, startIndex }: PageOptions): Query {
  return { COUNT: numberText("count", count), STARTINDEX: numberText("startIndex", startIndex) };
}
