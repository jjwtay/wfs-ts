import type { ExceptionReport, ExceptionType } from "@wfs-ts/wfs20";
import { getAttributes, getChildren, getTagName, isXmlText, type XmlElement } from "@xmlez/adapter";

const localName = (element: XmlElement): string => getTagName(element).replace(/^.*:/, "");

/** Whether `root` has the exceptions of WFS 1.0.0. */
export const isOldReport = (root: XmlElement): boolean =>
  localName(root) === "ServiceExceptionReport";

function exceptionOf(element: XmlElement): ExceptionType {
  const { code = "NoApplicableCode", locator } = getAttributes(element);
  const text = getChildren(element)
    .map((node) => (isXmlText(node) ? node["#text"] : ""))
    .join("")
    .trim();
  return {
    exceptionCode: code,
    ...(locator === undefined ? {} : { locator }),
    ...(text === "" ? {} : { ExceptionText: [text] }),
  };
}

/** The exceptions of WFS 1.0.0, in the form of the later versions. */
export function oldReport(root: XmlElement): ExceptionReport {
  const exceptions = getChildren(root).filter(
    (node): node is XmlElement => !isXmlText(node) && localName(node) === "ServiceException",
  );
  return {
    kind: "ExceptionReport",
    version: getAttributes(root)["version"] ?? "1.2.0",
    Exception: exceptions.map(exceptionOf),
  };
}
