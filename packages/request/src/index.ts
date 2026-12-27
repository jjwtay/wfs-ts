/**
 * Public API entry point for @wfs-ts/request. Re-exports only.
 */
export { type AxisOrder, axisOrderOf } from "@wms-ts/epsg";
export { boxInAxisOrder } from "./internal/box-in-axis-order.js";
export { describeFeatureTypeUrl } from "./internal/describe-feature-type.js";
export { getCapabilitiesUrl } from "./internal/get-capabilities.js";
export { getFeatureUrl } from "./internal/get-feature.js";
export { getPropertyValueUrl } from "./internal/get-property-value.js";
export { nextStartIndex } from "./internal/next-start-index.js";
export {
  describeStoredQueriesUrl,
  listStoredQueriesUrl,
  storedQueryUrl,
} from "./internal/stored-queries.js";
export { UnknownAxisOrderError } from "./internal/unknown-axis-order.js";
export type {
  BaseUrl,
  BoundingBox,
  DescribeFeatureTypeOptions,
  DescribeStoredQueriesOptions,
  GetCapabilitiesOptions,
  GetFeatureOptions,
  GetPropertyValueOptions,
  PageInfo,
  PageOptions,
  QueryOptions,
  RequestOptions,
  SortProperty,
  StoredQueryOptions,
  WfsVersion,
} from "./types.js";
