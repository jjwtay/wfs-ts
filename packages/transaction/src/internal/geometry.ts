import type { Field } from "@wfs-ts/schema";
import type { Geometry } from "geojson";

const TYPES: readonly unknown[] = [
  "Point",
  "LineString",
  "Polygon",
  "MultiPoint",
  "MultiLineString",
  "MultiPolygon",
  "GeometryCollection",
];

/** Whether `value` is a geometry of GeoJSON. */
export const isGeometry = (value: object): value is Geometry =>
  "type" in value &&
  TYPES.includes(value.type) &&
  ("coordinates" in value || "geometries" in value);

/** `geometry` as `field` wants it: a single one as the only one of several. */
export function fitting(geometry: Geometry, field: Field | undefined): Geometry {
  const wanted = field?.type === "geometry" ? field.geometryType : undefined;
  if (geometry.type === "Point" && wanted === "MultiPoint") {
    return { type: wanted, coordinates: [geometry.coordinates] };
  }
  if (geometry.type === "LineString" && wanted === "MultiLineString") {
    return { type: wanted, coordinates: [geometry.coordinates] };
  }
  if (geometry.type === "Polygon" && wanted === "MultiPolygon") {
    return { type: wanted, coordinates: [geometry.coordinates] };
  }
  return geometry;
}
