import { ServerExceptionError } from "@wfs-ts/parser";
import { XmlDataError } from "@xmlez/adapter";
import { describe, expect, it } from "vitest";

import { parseFeatureTypes } from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { roadWith, schemaOf } from "./helpers/schema.js";

const names = (...documents: readonly string[]) =>
  parseFeatureTypes(documents, adapter).featureTypes.map(({ name }) => name);

describe("parseFeatureTypes", () => {
  it.each(ADAPTERS)("reads a type and its fields, with %s", (_, each) => {
    const xml = roadWith(`<xsd:element name="geom" type="gml:PointPropertyType" minOccurs="0"/>
      <xsd:element name="lanes" type="xsd:int"/>`);
    expect(parseFeatureTypes(xml, each)).toEqual({
      featureTypes: [
        {
          name: "road",
          namespace: "http://example.com/ex",
          fields: [
            {
              name: "geom",
              namespace: "http://example.com/ex",
              type: "geometry",
              geometryType: "Point",
              typeName: "{http://www.opengis.net/gml/3.2}PointPropertyType",
              required: false,
              many: false,
              nillable: false,
            },
            {
              name: "lanes",
              namespace: "http://example.com/ex",
              type: "integer",
              typeName: "{http://www.w3.org/2001/XMLSchema}int",
              required: true,
              many: false,
              nillable: false,
            },
          ],
        },
      ],
      references: [],
      missing: [],
    });
  });

  it("reads a schema without prefixes, whose types have no name", () => {
    const xml = `<schema xmlns="http://www.w3.org/2001/XMLSchema" xmlns:g="http://www.opengis.net/gml/3.2" targetNamespace="urn:a">
      <import namespace="http://www.opengis.net/gml/3.2" schemaLocation="http://schemas.opengis.net/gml/3.2.1/gml.xsd"/>
      <element name="a" substitutionGroup="g:AbstractFeature"><complexType><complexContent>
        <extension base="g:AbstractFeatureType"><sequence><element name="b" type="string"/></sequence></extension>
      </complexContent></complexType></element></schema>`;
    const { featureTypes, references, missing } = parseFeatureTypes(xml, adapter);
    expect(featureTypes).toMatchObject([{ name: "a", fields: [{ name: "b", type: "string" }] }]);
    // Fields that do not have to be qualified have no namespace.
    expect(featureTypes[0]?.fields[0]).not.toHaveProperty("namespace");
    // That of GML is not needed.
    expect(references).toEqual([]);
    expect(missing).toEqual([]);
  });

  it("gives only elements that are features, and not abstract", () => {
    const xml = schemaOf(`<xsd:element name="note" type="xsd:string"/>
      <xsd:element name="Base" type="ex:BaseType" abstract="true" substitutionGroup="gml:AbstractFeature"/>
      <xsd:complexType name="BaseType"><xsd:complexContent><xsd:extension base="gml:AbstractFeatureType"/></xsd:complexContent></xsd:complexType>
      <xsd:element name="bySubstitution" substitutionGroup="ex:Base"/>
      <xsd:element name="byType" type="ex:BaseType"/>`);
    expect(names(xml)).toEqual(["bySubstitution", "byType"]);
  });

  it("knows the features of GML 3.1", () => {
    const xml = roadWith(`<xsd:element name="geom" type="gml:CurvePropertyType"/>`)
      .replaceAll('gml:AbstractFeature"', 'gml:_Feature"')
      .replace("http://www.opengis.net/gml/3.2", "http://www.opengis.net/gml");
    expect(parseFeatureTypes(xml, adapter).featureTypes).toMatchObject([
      { name: "road", fields: [{ geometryType: "LineString" }] },
    ]);
  });

  it("has the fields of the types that a type extends first", () => {
    const xml = schemaOf(`<xsd:element name="way" type="ex:WayType"/>
      <xsd:complexType name="WayType"><xsd:complexContent><xsd:extension base="ex:BaseType"><xsd:sequence>
        <xsd:element name="second" type="xsd:string"/></xsd:sequence></xsd:extension></xsd:complexContent></xsd:complexType>
      <xsd:complexType name="BaseType"><xsd:complexContent><xsd:extension base="gml:AbstractFeatureType"><xsd:sequence>
        <xsd:element name="first" type="xsd:string"/></xsd:sequence></xsd:extension></xsd:complexContent></xsd:complexType>`);
    expect(parseFeatureTypes(xml, adapter).featureTypes).toMatchObject([
      { fields: [{ name: "first" }, { name: "second" }] },
    ]);
  });

  it("ends for a schema that goes round in circles", () => {
    const xml = roadWith(
      `<xsd:group ref="ex:g"/><xsd:element name="s" type="ex:s"/>`,
      `<xsd:group name="g"><xsd:sequence><xsd:group ref="ex:g"/></xsd:sequence></xsd:group>
       <xsd:simpleType name="s"><xsd:restriction base="ex:s"/></xsd:simpleType>
       <xsd:element name="x" type="ex:x" substitutionGroup="ex:x"/>
       <xsd:complexType name="x"><xsd:complexContent><xsd:extension base="ex:x"/></xsd:complexContent></xsd:complexType>`,
    );
    expect(parseFeatureTypes(xml, adapter).featureTypes).toMatchObject([
      { name: "road", fields: [{ name: "s", type: "unknown" }] },
    ]);
  });
});

describe("several documents", () => {
  const imports =
    schemaOf(`<xsd:import namespace="urn:b" schemaLocation="https://example.com/b?a=1&amp;b=2"/>
    <xsd:include schemaLocation="more.xsd"/><xsd:import namespace="urn:c"/>`);

  it("tells which other documents there are", () => {
    expect(parseFeatureTypes(imports, adapter)).toEqual({
      featureTypes: [],
      references: [
        { namespace: "urn:b", location: "https://example.com/b?a=1&b=2" },
        { namespace: "http://example.com/ex", location: "more.xsd" },
      ],
      missing: [],
    });
  });

  it("finds types in all of them, and tells what is in none", () => {
    const road = roadWith(`<xsd:element name="kind" type="ex:kind"/>`);
    const kind = schemaOf(
      `<xsd:simpleType name="kind"><xsd:restriction base="xsd:int"/></xsd:simpleType>`,
    );
    const alone = parseFeatureTypes(road, adapter);
    expect(alone.featureTypes).toMatchObject([{ fields: [{ name: "kind", type: "unknown" }] }]);
    expect(alone.missing).toEqual(["{http://example.com/ex}kind"]);
    const both = parseFeatureTypes([road, kind], adapter);
    expect(both.featureTypes).toMatchObject([{ fields: [{ name: "kind", type: "integer" }] }]);
    expect(both.missing).toEqual([]);
  });

  it("tells that a type is missing that others extend", () => {
    const xml = schemaOf(`<xsd:element name="way" type="ex:WayType"/>
      <xsd:complexType name="WayType"><xsd:complexContent><xsd:extension base="ex:Other"/></xsd:complexContent></xsd:complexType>`);
    expect(parseFeatureTypes(xml, adapter)).toMatchObject({
      featureTypes: [],
      missing: ["{http://example.com/ex}Other"],
    });
  });
});

describe("other answers", () => {
  it("throws what the server says", () => {
    const xml = `<ows:ExceptionReport xmlns:ows="http://www.opengis.net/ows/1.1" version="2.0.0"><ows:Exception exceptionCode="InvalidParameterValue"><ows:ExceptionText>Could not find type</ows:ExceptionText></ows:Exception></ows:ExceptionReport>`;
    expect(() => parseFeatureTypes(xml, adapter)).toThrow(ServerExceptionError);
    expect(() => parseFeatureTypes(xml, adapter)).toThrow("Could not find type");
  });

  it("refuses a document that is no schema", () => {
    expect(() => parseFeatureTypes("<html/>", adapter)).toThrow(XmlDataError);
    expect(() => parseFeatureTypes(`<schema xmlns="urn:other"/>`, adapter)).toThrow(XmlDataError);
  });
});
