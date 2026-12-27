import type { GeometryType, ValueType } from "../types.js";
import { isGml, type Name, XSD } from "./names.js";

/** What a type is, and what its values can be. */
export type Content =
  | { readonly type: ValueType; readonly values?: readonly string[]; readonly maxLength?: number }
  | { readonly type: "geometry"; readonly geometryType?: GeometryType }
  | { readonly type: "complex" | "unknown" };

const INTEGERS =
  /^(?:integer|long|int|short|byte|(?:positive|negative|nonPositive|nonNegative)Integer|unsigned(?:Long|Int|Short|Byte))$/;

const OTHERS: Readonly<Record<string, ValueType | "unknown">> = {
  decimal: "number",
  double: "number",
  float: "number",
  boolean: "boolean",
  date: "date",
  dateTime: "dateTime",
  dateTimeStamp: "dateTime",
  time: "time",
  anyType: "unknown",
  anySimpleType: "unknown",
};

const GEOMETRIES: Readonly<Record<string, GeometryType | "any">> = {
  Geometry: "any",
  GeometricPrimitive: "any",
  Point: "Point",
  Curve: "LineString",
  LineString: "LineString",
  Surface: "Polygon",
  Polygon: "Polygon",
  MultiPoint: "MultiPoint",
  MultiCurve: "MultiLineString",
  MultiLineString: "MultiLineString",
  MultiSurface: "MultiPolygon",
  MultiPolygon: "MultiPolygon",
  MultiGeometry: "GeometryCollection",
};

function gmlContent(local: string): Content {
  const geometry = GEOMETRIES[/^(.+)PropertyType$/.exec(local)?.[1] ?? ""];
  if (geometry !== undefined) {
    return { type: "geometry", ...(geometry !== "any" && { geometryType: geometry }) };
  }
  if (/^(?:Measure|Length|Angle|Speed|Scale|Area|Volume)Type$/.test(local)) {
    return { type: "number" };
  }
  return { type: /^Code(?:WithAuthority)?Type$/.test(local) ? "string" : "complex" };
}

/** What a type of XML Schema or GML is, or `undefined` for another one. */
export function knownContent({ namespace, local }: Name): Content | undefined {
  if (namespace === XSD) {
    return { type: INTEGERS.test(local) ? "integer" : (OTHERS[local] ?? "string") };
  }
  return isGml(namespace) ? gmlContent(local) : undefined;
}
