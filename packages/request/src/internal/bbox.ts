import { axisOrderOf } from "@wms-ts/epsg";

import type { QueryOptions } from "../types.js";
import { UnknownAxisOrderError } from "./unknown-axis-order.js";
import { list } from "./url.js";

const DEGREES = "urn:ogc:def:crs:EPSG::4326";

/** The `BBOX`: in the order of the axes of its system, whose name comes after it. */
export function bboxText(options: QueryOptions): string | undefined {
  const { bbox, bboxSrsName: srsName = options.srsName ?? DEGREES } = options;
  if (bbox === undefined) {
    return undefined;
  }
  const [west, south, east, north] = bbox;
  if (!bbox.every(Number.isFinite) || west >= east || south >= north) {
    throw new RangeError(
      `bbox has to be [west, south, east, north] with west < east and south < north, got [${bbox.join(", ")}]`,
    );
  }
  const axisOrder = options.axisOrder ?? axisOrderOf(srsName);
  if (axisOrder === undefined) {
    throw new UnknownAxisOrderError(srsName);
  }
  return list([...(axisOrder === "east-north" ? bbox : [south, west, north, east]), srsName]);
}
