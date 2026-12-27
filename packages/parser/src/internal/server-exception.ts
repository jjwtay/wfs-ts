import type { ExceptionReport } from "@wfs-ts/wfs20";
import { XmlDataError } from "@xmlez/adapter";

/** The code and the text of each exception in `report`. */
function textOf({ Exception }: ExceptionReport): string {
  return Exception.map(({ exceptionCode, ExceptionText = [] }) =>
    [exceptionCode, ExceptionText.map((text) => text.trim()).join(" ")]
      .filter((part) => part !== "")
      .join(": "),
  ).join("; ");
}

/**
 * Is thrown when a server answers with an exception in place of what was asked for. The `reason` has
 * what the server says. It is an `XmlDataError` of `@xmlez/adapter`, as any other document is that
 * was not asked for.
 */
export class ServerExceptionError extends XmlDataError {
  override readonly name = "ServerExceptionError";
  /** The answer, as {@link parseException} gives it. */
  readonly report: ExceptionReport;

  /** @param report - The answer. */
  constructor(report: ExceptionReport) {
    const text = textOf(report);
    super(
      "/ExceptionReport",
      text === ""
        ? "the server reports an error, and does not say which"
        : `the server reports an error: ${text}`,
    );
    this.report = report;
  }
}
