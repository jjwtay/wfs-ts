import { describe, expect, it } from "vitest";

import { nextStartIndex } from "../src/index.js";

const NEXT = "http://example.com/";

describe("nextStartIndex", () => {
  it.each([
    ["more are matched", { count: 2 }, { matched: 5, returned: 2 }, 2],
    [
      "more are matched after a later page",
      { count: 2, startIndex: 2 },
      { matched: 5, returned: 2 },
      4,
    ],
    ["the server gives fewer than asked for", { count: 9 }, { matched: 5, returned: 2 }, 2],
    ["the number is not known, but there is a link", {}, { returned: 2, next: NEXT }, 2],
    ["the number is not known, and the page is full", { count: 2 }, { returned: 2 }, 2],
  ])("goes on when %s", (_, options, info, expected) => {
    expect(nextStartIndex(options, info)).toBe(expected);
  });

  it.each([
    ["all were given", { count: 2, startIndex: 4 }, { matched: 5, returned: 1 }],
    ["all were given, whatever the link", { count: 5 }, { matched: 5, returned: 5, next: NEXT }],
    ["the number is not known, and the page is not full", { count: 3 }, { returned: 2 }],
    [
      "no features came, so that it always ends",
      { count: 2 },
      { matched: 5, returned: 0, next: NEXT },
    ],
    ["the server does not count at all", { count: 2 }, {}],
  ])("ends when %s", (_, options, info) => {
    expect(nextStartIndex(options, info)).toBeUndefined();
  });
});
