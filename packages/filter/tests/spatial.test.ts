import type { Point, Polygon } from "geojson";
import { UnknownAxisOrderError } from "@wfs-ts/request";
import { describe, expect, it } from "vitest";

import { and, beyondDistance, filterXml, inBox, spatial, withinDistance } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { short } from "./helpers/xml.js";

const WGS84 = "urn:ogc:def:crs:EPSG::4326";
const GEOM = "<ValueReference>geom</ValueReference>";
const POINT: Point = { type: "Point", coordinates: [4, 52] };
const POLYGON: Polygon = {
  type: "Polygon",
  coordinates: [
    [
      [4, 52],
      [5, 52],
      [5, 53],
      [4, 52],
    ],
  ],
};

describe("spatial", () => {
  it.each(ADAPTERS)(
    "writes the property first and then GML of the geometry, with %s",
    (_, each) => {
      const xml = filterXml(spatial("Within", "geom", POLYGON), each);
      expect(xml).toMatch(
        /<fes:Within><fes:ValueReference>geom<\/fes:ValueReference><gml:Polygon [^>]*srsName="urn:ogc:def:crs:EPSG::4326"/,
      );
      expect(xml).toContain("<gml:posList>52 4 52 5 53 5 52 4</gml:posList>");
      expect(xml).toMatch(/xmlns:gml="http:\/\/www\.opengis\.net\/gml\/3\.2"/);
    },
  );

  it("takes coordinates of another system, x first, and writes them in the order of its axes", () => {
    const point: Point = { type: "Point", coordinates: [150000, 460000] };
    const inSystem = (srsName: string, axisOrder?: "north-east") =>
      short(spatial("Intersects", "geom", point, { srsName, ...(axisOrder && { axisOrder }) }));
    expect(inSystem("EPSG:28992")).toContain("<pos>150000 460000</pos>");
    expect(inSystem("EPSG:28992")).toContain(`srsName="EPSG:28992"`);
    expect(inSystem("EPSG:28992", "north-east")).toContain("<pos>460000 150000</pos>");
    expect(() => inSystem("EPSG:99999")).toThrow(UnknownAxisOrderError);
  });

  it("gives every geometry of a filter an identifier of its own", () => {
    const one = spatial("Intersects", "geom", POLYGON);
    const ids = [...short(and(one, one, one)).matchAll(/gml:id="([^"]+)"/g)].map(([, id]) => id);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });

  it("does not change a predicate when it is written", () => {
    const predicate = and(spatial("Intersects", "geom", POINT), spatial("Within", "geom", POLYGON));
    expect(short(predicate)).toBe(short(predicate));
  });
});

const envelope = (corners: readonly [string, string], srsName = WGS84) =>
  `<Envelope srsName="${srsName}"><lowerCorner>${corners[0]}</lowerCorner><upperCorner>${corners[1]}</upperCorner></Envelope>`;

describe("inBox", () => {
  it("takes west, south, east and north, for the geometry that features have", () => {
    expect(short(inBox([3, 50, 7, 54]))).toBe(`<BBOX>${envelope(["50 3", "54 7"])}</BBOX>`);
  });

  it("can name the geometry and the system", () => {
    const options = { property: "geom", srsName: "EPSG:3857" };
    expect(short(inBox([3, 50, 7, 54], options))).toBe(
      `<BBOX>${GEOM}${envelope(["3 50", "7 54"], "EPSG:3857")}</BBOX>`,
    );
  });

  it("checks the box, and never guesses the order of the axes", () => {
    expect(() => inBox([7, 50, 3, 54])).toThrow(RangeError);
    expect(() => inBox([3, 50, 7, 54], { srsName: "EPSG:99999" })).toThrow(UnknownAxisOrderError);
  });
});

describe("the distances", () => {
  it("are in meters, or in the unit that is given", () => {
    expect(short(withinDistance("geom", POINT, 500))).toMatch(
      /^<DWithin><ValueReference>geom<\/ValueReference><Point [^>]*><pos>52 4<\/pos><\/Point><Distance uom="m">500<\/Distance><\/DWithin>$/,
    );
    expect(short(beyondDistance("geom", POINT, 5, { unit: "km" }))).toMatch(
      /^<Beyond>.*<Distance uom="km">5<\/Distance><\/Beyond>$/,
    );
    expect(() => withinDistance("geom", POINT, -1)).toThrow(RangeError);
  });
});
