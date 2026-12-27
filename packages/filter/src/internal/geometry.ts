import { fromGeoJson } from "@gml-ts/geojson";
import { buildGml } from "@gml-ts/parser/gml32";
import {
  axisOrderOf,
  type BoundingBox,
  boxInAxisOrder,
  UnknownAxisOrderError,
} from "@wfs-ts/request";
import { createElement, createText, type XmlDocument, type XmlElement } from "@xmlez/adapter";
import type { Geometry } from "geojson";

import type { GeometryOptions } from "../types.js";

export const GML = "http://www.opengis.net/gml/3.2";
const DEGREES = "urn:ogc:def:crs:EPSG::4326";

/** The root element that `build` gives to its adapter, instead of its text. */
export function elementOf(
  build: (serialize: (document: XmlDocument) => string) => unknown,
): XmlElement {
  let root: XmlElement | undefined;
  build((document) => {
    [root] = document;
    return "";
  });
  if (root === undefined) {
    throw new TypeError("nothing was written");
  }
  return root;
}

function notParsed(): never {
  throw new TypeError("this adapter only writes");
}

/** GML 3.2 of a geometry, whose coordinates have x first and are those of `srsName`. */
export function geometryElement(
  geometry: Geometry,
  { srsName = DEGREES, axisOrder = axisOrderOf(srsName) }: GeometryOptions = {},
): XmlElement {
  if (axisOrder === undefined) {
    throw new UnknownAxisOrderError(srsName);
  }
  const document = fromGeoJson(geometry, {
    srsName,
    axisOrder: axisOrder === "east-north" ? "xy" : "yx",
    // They are in this system already.
    reproject: (position) => position,
  });
  return elementOf((serialize) => buildGml(document, { parse: notParsed, serialize }));
}

/** GML 3.2 of a box. */
export function envelopeElement(
  bbox: BoundingBox,
  { srsName = DEGREES, axisOrder }: GeometryOptions = {},
): XmlElement {
  const numbers = boxInAxisOrder(bbox, srsName, axisOrder);
  const corner = (name: string, from: number): XmlElement =>
    createElement(`gml:${name}`, {}, [createText(numbers.slice(from, from + 2).join(" "))]);
  return createElement("gml:Envelope", { "xmlns:gml": GML, srsName }, [
    corner("lowerCorner", 0),
    corner("upperCorner", 2),
  ]);
}
