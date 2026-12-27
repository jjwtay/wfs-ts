import type { ExceptionReport } from "@wfs-ts/wfs20";
import { XmlDataError } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import { parseException, ServerExceptionError } from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { capabilities, exceptions, OLD_EXCEPTIONS } from "./helpers/documents.js";

const EXPECTED = {
  exceptionCode: "InvalidParameterValue",
  ExceptionText: ["There is no type nope."],
};

describe("parseException", () => {
  it.each(ADAPTERS)("reads the exceptions of WFS 2.0, with %s", (_, each) => {
    const report = parseException(exceptions(), each);
    expectTypeOf(report).toEqualTypeOf<ExceptionReport>();
    expect(report).toEqual({
      kind: "ExceptionReport",
      version: "2.0.0",
      Exception: [{ ...EXPECTED, locator: "typename" }],
    });
  });

  it("reads those of WFS 1.1.0", () => {
    const report = parseException(exceptions("http://www.opengis.net/ows", "1.0.0"), adapter);
    expect(report).toMatchObject({ version: "1.0.0", Exception: [EXPECTED] });
  });

  it.each(ADAPTERS)("gives those of WFS 1.0.0 in the same form, with %s", (_, each) => {
    expect(parseException(OLD_EXCEPTIONS, each)).toEqual({
      kind: "ExceptionReport",
      version: "1.2.0",
      Exception: [
        { ...EXPECTED, locator: "typeName" },
        // As OWS has it for an exception without a code of its own.
        { exceptionCode: "NoApplicableCode" },
      ],
    });
  });

  it("rejects another document", () => {
    expect(() => parseException(capabilities(), adapter)).toThrow(XmlDataError);
  });
});

describe("ServerExceptionError", () => {
  it("has the whole answer, and says so when it is empty", () => {
    const report = parseException(exceptions(), adapter);
    expect(new ServerExceptionError(report).report).toBe(report);
    const empty = new ServerExceptionError({ ...report, Exception: [] });
    expect(empty.message).toContain("does not say which");
  });
});
