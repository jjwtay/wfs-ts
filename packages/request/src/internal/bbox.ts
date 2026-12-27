import type { QueryOptions } from "../types.js";
import { boxInAxisOrder } from "./box-in-axis-order.js";
import { list } from "./url.js";

const DEGREES = "urn:ogc:def:crs:EPSG::4326";

/** The `BBOX`: in the order of the axes of its system, whose name comes after it. */
export function bboxText(options: QueryOptions): string | undefined {
  const { bbox, bboxSrsName: srsName = options.srsName ?? DEGREES, axisOrder } = options;
  return bbox && list([...boxInAxisOrder(bbox, srsName, axisOrder), srsName]);
}
