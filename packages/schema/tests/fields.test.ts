import { describe, expect, expectTypeOf, it } from "vitest";

import { type Field, type GeometryType, parseFeatureTypes } from "../src/index.js";
import { adapter } from "./helpers/adapters.js";
import { roadWith } from "./helpers/schema.js";

function fieldsOf(particles: string, others?: string): readonly Field[] {
  return parseFeatureTypes(roadWith(particles, others), adapter).featureTypes[0]?.fields ?? [];
}
const fieldOf = (type: string, others?: string) =>
  fieldsOf(`<xsd:element name="a" type="${type}"/>`, others)[0];

const valuesOf = (field: Field) => (field.type === "string" ? field.values : undefined);

describe("the type of a field", () => {
  it.each([
    ["xsd:string", "string"],
    ["xsd:anyURI", "string"],
    ["xsd:gYear", "string"],
    ["xsd:long", "integer"],
    ["xsd:integer", "integer"],
    ["xsd:unsignedByte", "integer"],
    ["xsd:decimal", "number"],
    ["xsd:double", "number"],
    ["xsd:boolean", "boolean"],
    ["xsd:date", "date"],
    ["xsd:dateTime", "dateTime"],
    ["xsd:time", "time"],
    ["xsd:anyType", "unknown"],
    ["gml:MeasureType", "number"],
    ["gml:CodeType", "string"],
    ["gml:TimeInstantPropertyType", "complex"],
  ])("of %s is %s", (type, expected) => {
    expect(fieldOf(type)?.type).toBe(expected);
  });

  it.each([
    ["Point", "Point"],
    ["Curve", "LineString"],
    ["LineString", "LineString"],
    ["Surface", "Polygon"],
    ["Polygon", "Polygon"],
    ["MultiPoint", "MultiPoint"],
    ["MultiCurve", "MultiLineString"],
    ["MultiLineString", "MultiLineString"],
    ["MultiSurface", "MultiPolygon"],
    ["MultiPolygon", "MultiPolygon"],
    ["MultiGeometry", "GeometryCollection"],
    ["Geometry", undefined],
  ])("is a geometry for gml:%sPropertyType", (name, geometryType) => {
    const field = fieldOf(`gml:${name}PropertyType`);
    expect(field?.type).toBe("geometry");
    expect(field?.type === "geometry" ? field.geometryType : "none").toBe(geometryType);
  });

  it("is complex for a type with elements, and that of the text for one with only attributes", () => {
    const others = `<xsd:complexType name="c"><xsd:sequence><xsd:element name="x" type="xsd:string"/></xsd:sequence></xsd:complexType>
      <xsd:complexType name="t"><xsd:simpleContent><xsd:extension base="xsd:double"><xsd:attribute name="u"/></xsd:extension></xsd:simpleContent></xsd:complexType>`;
    expect(fieldOf("ex:c", others)?.type).toBe("complex");
    expect(fieldOf("ex:t", others)?.type).toBe("number");
    expect(fieldsOf(`<xsd:element name="a"/>`)[0]).toMatchObject({ name: "a", type: "unknown" });
  });

  it("tells the kinds apart", () => {
    expectTypeOf<Extract<Field, { type: "geometry" }>["geometryType"]>().toEqualTypeOf<
      GeometryType | undefined
    >();
    expectTypeOf(valuesOf).returns.toEqualTypeOf<readonly string[] | undefined>();
  });
});

describe("the limits of a field", () => {
  it("has the greatest length", () => {
    const [field] = fieldsOf(`<xsd:element name="a" nillable="true"><xsd:simpleType>
      <xsd:restriction base="xsd:string"><xsd:maxLength value="30"/></xsd:restriction></xsd:simpleType></xsd:element>`);
    expect(field).toMatchObject({ type: "string", maxLength: 30, nillable: true });
    expect(field).not.toHaveProperty("typeName");
  });

  it("has the values, of the last type that has any", () => {
    const others = `<xsd:simpleType name="all"><xsd:restriction base="xsd:string"><xsd:maxLength value="5"/><xsd:enumeration value="a"/><xsd:enumeration value="b"/></xsd:restriction></xsd:simpleType>
      <xsd:simpleType name="some"><xsd:restriction base="ex:all"><xsd:enumeration value="b"/></xsd:restriction></xsd:simpleType>
      <xsd:simpleType name="either"><xsd:union memberTypes="ex:all xsd:int"/></xsd:simpleType>`;
    expect(fieldOf("ex:all", others)).toMatchObject({ values: ["a", "b"], maxLength: 5 });
    expect(fieldOf("ex:some", others)).toMatchObject({ values: ["b"], maxLength: 5 });
    // Any text is a value of a union, as far as is known here.
    expect(fieldOf("ex:either", others)).toMatchObject({ type: "string" });
    expect(fieldOf("ex:either", others)).not.toHaveProperty("values");
  });

  it("has what is written about it", () => {
    const [field] = fieldsOf(`<xsd:element name="a" type="xsd:string"><xsd:annotation>
      <xsd:documentation> The name </xsd:documentation></xsd:annotation></xsd:element>`);
    expect(field?.description).toBe("The name");
  });
});

const A = `<xsd:element name="a" type="xsd:string"/>`;
const summary = (particles: string, others?: string) =>
  fieldsOf(particles, others).map(({ name, required, many }) => [name, required, many]);

describe("where a field is", () => {
  it("tells whether it has to be there, and whether there can be more than one", () => {
    expect(summary(A)).toEqual([["a", true, false]]);
    expect(
      summary(`<xsd:element name="a" type="xsd:string" minOccurs="0" maxOccurs="unbounded"/>`),
    ).toEqual([["a", false, true]]);
    expect(summary(`<xsd:choice>${A}</xsd:choice>`)).toEqual([["a", false, false]]);
    expect(summary(`<xsd:sequence minOccurs="0" maxOccurs="2">${A}</xsd:sequence>`)).toEqual([
      ["a", false, true],
    ]);
    expect(summary(`<xsd:element name="a" type="xsd:string" maxOccurs="0"/>`)).toEqual([]);
  });

  it("can be in a group, and an element of its own", () => {
    const others = `<xsd:group name="g"><xsd:sequence>${A}</xsd:sequence></xsd:group>
      <xsd:element name="top" type="xsd:int"/>`;
    expect(summary(`<xsd:group ref="ex:g" minOccurs="0"/>`, others)).toEqual([["a", false, false]]);
    expect(fieldsOf(`<xsd:element ref="ex:top" minOccurs="0"/>`, others)).toMatchObject([
      { name: "top", namespace: "http://example.com/ex", type: "integer", required: false },
    ]);
    expect(fieldsOf(`<xsd:element ref="gml:other"/>`)).toMatchObject([
      { name: "other", namespace: "http://www.opengis.net/gml/3.2", type: "unknown" },
    ]);
  });
});
