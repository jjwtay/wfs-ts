import { type AxisOrder, axisOrderOf } from "@wms-ts/epsg";

import type { BoundingBox } from "../types.js";
import { UnknownAxisOrderError } from "./unknown-axis-order.js";

/**
 * The numbers of a box in the order of the axes of its system, in which WFS 2.0 has them: the two of
 * the lower corner, and then the two of the upper one. The other functions do this by themselves; it
 * is for requests that you write yourself.
 *
 * @param bbox - The box, as `[west, south, east, north]`.
 * @param srsName - The coordinate reference system of the box.
 * @param axisOrder - The order of its axes, instead of that of {@link axisOrderOf}.
 * @returns The four numbers.
 * @throws {@link UnknownAxisOrderError} when the order is not known and not given; `RangeError` when
 * the west is not less than the east, or the south not less than the north.
 *
 * @example
 * ```ts
 * import { boxInAxisOrder } from "@wfs-ts/request";
 *
 * boxInAxisOrder([3, 50, 7, 54], "urn:ogc:def:crs:EPSG::4326"); // [50, 3, 54, 7]
 * ```
 */
export function boxInAxisOrder(
  bbox: BoundingBox,
  srsName: string,
  axisOrder: AxisOrder | undefined = axisOrderOf(srsName),
): readonly [number, number, number, number] {
  const [west, south, east, north] = bbox;
  if (!bbox.every(Number.isFinite) || west >= east || south >= north) {
    throw new RangeError(
      `bbox has to be [west, south, east, north] with west < east and south < north, got [${bbox.join(", ")}]`,
    );
  }
  if (axisOrder === undefined) {
    throw new UnknownAxisOrderError(srsName);
  }
  return axisOrder === "east-north" ? bbox : [south, west, north, east];
}
