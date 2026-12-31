import { type XmlReadReport, XmlDataError } from "@xmlez/adapter";
import { describe, expect, it } from "vitest";

import {
  buildCapabilities,
  parseCapabilities,
  parseException,
  type ParseOptions,
  parseStoredQueries,
  parseStoredQueryDescriptions,
  parseTransactionResponse,
  ServerExceptionError,
} from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { exceptions, STORED_QUERY_DESCRIPTIONS } from "./helpers/documents.js";

const NAMESPACES = `xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:ows="http://www.opengis.net/ows/1.1" xmlns:fes="http://www.opengis.net/fes/2.0"`;

const CAPABILITIES = `<wfs:WFS_Capabilities ${NAMESPACES} version="2.0.0">
  <ows:ServiceIdentification>
    <ows:Title>Roads of the city</ows:Title>
    <ows:ServiceType>WFS</ows:ServiceType>
    <ows:ServiceTypeVersion>2.0.0</ows:ServiceTypeVersion>
  </ows:ServiceIdentification>
  <ows:ServiceProvider>
    <ows:ProviderName>The city</ows:ProviderName>
    <ows:ServiceContact><ows:PositionName>Maps</ows:PositionName></ows:ServiceContact>
  </ows:ServiceProvider>
  <wfs:FeatureTypeList>
    <wfs:FeatureType><wfs:Name>ex:roads</wfs:Name><wfs:Title>Roads</wfs:Title><wfs:NoCRS/></wfs:FeatureType>
  </wfs:FeatureTypeList>
  <fes:Filter_Capabilities>
    <fes:Conformance>
      <fes:Constraint name="ImplementsQuery"><ows:NoValues/><ows:DefaultValue>TRUE</ows:DefaultValue></fes:Constraint>
    </fes:Conformance>
    <fes:Spatial_Capabilities>
      <fes:GeometryOperands><fes:GeometryOperand name="gml:Point"/></fes:GeometryOperands>
      <fes:SpatialOperators><fes:SpatialOperator name="BBOX"/></fes:SpatialOperators>
    </fes:Spatial_Capabilities>
    <fes:Temporal_Capabilities>
      <fes:TemporalOperands><fes:TemporalOperand name="gml:TimeInstant"/></fes:TemporalOperands>
      <fes:TemporalOperators><fes:TemporalOperator name="During"/></fes:TemporalOperators>
    </fes:Temporal_Capabilities>
    <fes:Functions>
      <fes:Function name="min">
        <fes:Returns>xs:double</fes:Returns>
        <fes:Arguments><fes:Argument name="a"><fes:Type>xs:double</fes:Type></fes:Argument></fes:Arguments>
      </fes:Function>
    </fes:Functions>
  </fes:Filter_Capabilities>
</wfs:WFS_Capabilities>`;

/** The elements that the schema requires and that are filled in, with the path of what has them. */
const FILLED_IN = [
  ["ows:ServiceType", "ServiceIdentification"],
  ["ows:ProviderName", "ServiceProvider"],
  ["ows:ServiceContact", "ServiceProvider"],
  ["fes:Conformance", "Filter_Capabilities"],
  ["fes:GeometryOperands", "Filter_Capabilities/Spatial_Capabilities"],
  ["fes:SpatialOperators", "Filter_Capabilities/Spatial_Capabilities"],
  ["fes:TemporalOperands", "Filter_Capabilities/Temporal_Capabilities"],
  ["fes:TemporalOperators", "Filter_Capabilities/Temporal_Capabilities"],
  ["fes:Returns", "Filter_Capabilities/Functions/Function[0]"],
  ["fes:Type", "Filter_Capabilities/Functions/Function[0]/Arguments/Argument[0]"],
] as const;

/** `xml` with `other` in place of its first element called `name`. */
function replaced(xml: string, name: string, other = ""): string {
  const element = new RegExp(`<${name}>.*?</${name}>`, "s");
  expect(xml).toMatch(element);
  return xml.replace(element, other);
}

/** What `parse` gives, and the reason and the path of each report. */
function read<T>(parse: (options: ParseOptions) => T): readonly [T, readonly string[]] {
  const reports: XmlReadReport[] = [];
  const result = parse({ onReport: (report) => reports.push(report) });
  return [result, reports.map(({ reason, path }) => `${reason} ${path}`)];
}

describe.each(ADAPTERS)("a document without something that it needs, with %s", (_, adapter) => {
  it("keeps the name of a provider without a contact", () => {
    const xml = replaced(CAPABILITIES, "ows:ServiceContact");
    const { ServiceProvider } = parseCapabilities(xml, adapter);
    expect(ServiceProvider).toMatchObject({ ProviderName: "The city", ServiceContact: {} });
  });

  it("keeps the operators of a server that does not say what it conforms to", () => {
    const xml = replaced(CAPABILITIES, "fes:Conformance");
    const { Filter_Capabilities: filters } = parseCapabilities(xml, adapter);
    expect(filters?.Conformance).toEqual({ Constraint: [] });
    expect(filters?.Spatial_Capabilities?.SpatialOperators.SpatialOperator).toEqual([
      { name: "BBOX" },
    ]);
  });

  it.each(FILLED_IN)("reads a missing %s as an empty one, and tells of it", (name, parent) => {
    const xml = replaced(CAPABILITIES, name);
    const [document, reports] = read((options) => parseCapabilities(xml, adapter, options));
    const empty = replaced(CAPABILITIES, name, `<${name}/>`);
    expect(document).toEqual(parseCapabilities(empty, adapter));
    const path = `/WFS_Capabilities/${parent}/${name.replace(/^.*:/, "")}`;
    expect(reports).toEqual([`defaultUsed ${path}`]);

    const written = buildCapabilities(document, adapter);
    expect(parseCapabilities(written, adapter, { errors: "throw" })).toEqual(document);
    expect(() => parseCapabilities(xml, adapter, { errors: "throw" })).toThrow(XmlDataError);
  });

  it("leaves out a feature type without a name, which is what the rest is about", () => {
    const xml = replaced(CAPABILITIES, "wfs:Name");
    const [document, reports] = read((options) => parseCapabilities(xml, adapter, options));
    expect(document.FeatureTypeList?.FeatureType).toEqual([]);
    expect(reports).toEqual(["invalid /WFS_Capabilities/FeatureTypeList/FeatureType[0]"]);
  });

  it("keeps the text of an exception without a code", () => {
    const xml = exceptions().replace(`exceptionCode="InvalidParameterValue"`, "");
    const [report, reports] = read((options) => parseException(xml, adapter, options));
    expect(report.Exception).toEqual([
      {
        exceptionCode: "NoApplicableCode",
        locator: "typename",
        ExceptionText: ["There is no type nope."],
      },
    ]);
    expect(reports).toEqual(["defaultUsed /ExceptionReport/Exception[0]/@exceptionCode"]);

    const run = () => parseStoredQueries(xml, adapter);
    expect(run).toThrow(ServerExceptionError);
    expect(run).toThrow("There is no type nope.");
  });

  it("keeps a parameter of a stored query without a type", () => {
    const xml = STORED_QUERY_DESCRIPTIONS.replace(` type="xs:string"`, "");
    const [[query], reports] = read((options) =>
      parseStoredQueryDescriptions(xml, adapter, options),
    );
    expect(query?.Parameter).toEqual([{ name: "ID", type: "" }]);
    expect(reports).toEqual([
      "defaultUsed /DescribeStoredQueriesResponse/StoredQueryDescription[0]/Parameter[0]/@type",
    ]);
  });

  it("keeps the identifiers of new features when a transaction has no summary", () => {
    const xml = `<wfs:TransactionResponse ${NAMESPACES} version="2.0.0">
      <wfs:InsertResults><wfs:Feature><fes:ResourceId rid="roads.7"/></wfs:Feature></wfs:InsertResults>
    </wfs:TransactionResponse>`;
    const [response, reports] = read((options) => parseTransactionResponse(xml, adapter, options));
    expect(response).toMatchObject({
      TransactionSummary: {},
      InsertResults: { Feature: [{ ResourceId: [{ rid: "roads.7" }] }] },
    });
    expect(reports).toEqual(["defaultUsed /TransactionResponse/TransactionSummary"]);
    const strict = () => parseTransactionResponse(xml, adapter, { errors: "throw" });
    expect(strict).toThrow(XmlDataError);
  });
});
