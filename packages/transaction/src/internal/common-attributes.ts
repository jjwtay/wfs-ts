import type { ActionOptions } from "../types.js";

/** The attributes that every action can have. */
export const commonAttributes = ({ handle }: ActionOptions): ActionOptions =>
  handle === undefined ? {} : { handle };
