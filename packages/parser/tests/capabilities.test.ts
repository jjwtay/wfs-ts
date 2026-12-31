import type { WFSCapabilities } from "@wfs-ts/wfs20";
import { type XmlReadReport, XmlDataError } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildCapabilities,
  parseCapabilities,
  ServerExceptionError,
  UnsupportedVersionError,
} from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { capabilities, exceptions, OLD_EXCEPTIONS } from "./helpers/documents.js";

describe("parseCapabilities", () => {
  it.each(ADAPTERS)("reads what a server offers, with %s", (_, each) => {
    const document = parseCapabilities(capabilities(), each);
    expectTypeOf(document).toEqualTypeOf<WFSCapabilities>();
    expect(document.version).toBe("2.0.0");
    expect(document.FeatureTypeList?.FeatureType).toMatchObject([
      {
        Name: "ex:roads",
        Title: [{ value: "Roads" }],
        DefaultCRS: "urn:ogc:def:crs:EPSG::28992",
        OtherCRS: ["urn:ogc:def:crs:EPSG::4326"],
        WGS84BoundingBox: [{ LowerCorner: [3.2, 50.7], UpperCorner: [7.2, 53.6] }],
      },
    ]);
    expect(document.Filter_Capabilities?.Conformance.Constraint).toHaveLength(1);
  });

  it("reads 2.0.2, which has the same schema", () => {
    expect(parseCapabilities(capabilities("", "2.0.2"), adapter).version).toBe("2.0.2");
  });

  it("tells of what it leaves out, or throws at the first error", () => {
    const xml = capabilities("<ex:Extra/><ows:Operation/>");
    const reports: XmlReadReport[] = [];
    const document = parseCapabilities(xml, adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(document.OperationsMetadata?.Operation).toHaveLength(4);
    expect(reports.map(({ name }) => name)).toContain("{http://example.com/ex}Extra");
    expect(reports.length).toBeGreaterThan(1);
    expect(parseCapabilities(xml, adapter)).toEqual(document);
    expect(() => parseCapabilities(xml, adapter, { errors: "throw" })).toThrow(XmlDataError);
  });

  it("keeps a provider name when ServiceContact is missing", () => {
    const xml = capabilities().replace(
      "  <ows:OperationsMetadata>",
      "  <ows:ServiceProvider><ows:ProviderName>The city</ows:ProviderName></ows:ServiceProvider>\n  <ows:OperationsMetadata>",
    );
    const reports: XmlReadReport[] = [];
    const document = parseCapabilities(xml, adapter, { onReport: (report) => reports.push(report) });
    expect(document.ServiceProvider?.ProviderName).toBe("The city");
    expect(reports).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: "/WFS_Capabilities/ServiceProvider", message: expect.stringContaining("ServiceContact") }),
    ]));
    expect(() => parseCapabilities(xml, adapter, { errors: "throw" })).toThrow("ServiceContact: missing required value");
  });

  it("refuses another version, and names it", () => {
    const old = `<WFS_Capabilities xmlns="http://www.opengis.net/wfs" version="1.1.0"/>`;
    const run = () => parseCapabilities(old, adapter);
    expect(run).toThrow(UnsupportedVersionError);
    expect(run).toThrow("WFS 1.1.0 is not supported, only WFS 2.0");
    expect(() => parseCapabilities(capabilities("", "3.0.0"), adapter)).toThrow("WFS 3.0.0");
  });

  it.each([
    ["OWS 1.1", exceptions()],
    ["OWS 1.0", exceptions("http://www.opengis.net/ows", "1.0.0")],
    ["WFS 1.0.0", OLD_EXCEPTIONS],
  ])("throws what the server says in an exception of %s", (_, xml) => {
    const run = () => parseCapabilities(xml, adapter);
    expect(run).toThrow(ServerExceptionError);
    expect(run).toThrow(XmlDataError);
    expect(run).toThrow("InvalidParameterValue: There is no type nope.");
  });

  it("rejects another document", () => {
    expect(() => parseCapabilities("<html/>", adapter)).toThrow(XmlDataError);
  });
});

describe("buildCapabilities", () => {
  it.each(ADAPTERS)("writes a document that reads the same, with %s", (_, each) => {
    const document = parseCapabilities(capabilities(), each);
    const xml = buildCapabilities(document, each);
    expect(xml).toMatch(/^<WFS_Capabilities [^>]*xmlns="http:\/\/www\.opengis\.net\/wfs\/2\.0"/);
    expect(parseCapabilities(xml, each)).toEqual(document);
  });
});
