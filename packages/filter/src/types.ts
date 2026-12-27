/** Shared public types of @wfs-ts/filter. */
import type { AxisOrder, GetFeatureOptions } from "@wfs-ts/request";
import type {
  BinaryLogicOpType,
  Function as FesFunction,
  Literal,
  ValueReference,
} from "@wfs-ts/wfs20";

/**
 * A condition that a feature fulfills or not: an element of FES 2.0, typed by `@wfs-ts/wfs20`. The
 * functions of this package make them, and {@link filterXml} writes them.
 */
export type Predicate = NonNullable<BinaryLogicOpType["items"]>[number];

/** What a predicate compares: a property, a function of the server, or a value. */
export type Operand = ValueReference | FesFunction | Literal;

/** A value to compare with. A `Date` is written in UTC. */
export type Value = string | number | boolean | Date;

/** The options of the comparisons. */
export interface ComparisonOptions {
  /**
   * Whether capital and small letters are different. Not every server heeds it.
   *
   * @defaultValue None: the server takes it as `true`.
   */
  readonly matchCase?: boolean;
}

/** How the coordinates of a geometry are meant. */
export interface GeometryOptions {
  /**
   * The coordinate reference system of the coordinates. They are written as they are, and not
   * converted to it.
   *
   * @defaultValue `urn:ogc:def:crs:EPSG::4326`: degrees, as GeoJSON has them.
   */
  readonly srsName?: string;
  /**
   * The order of the axes of `srsName`, in which the coordinates are written. They are given with the
   * easting or longitude first, whatever this is.
   *
   * @defaultValue That of `axisOrderOf` of `@wfs-ts/request`. When it does not know the system, an
   * `UnknownAxisOrderError` is thrown.
   */
  readonly axisOrder?: AxisOrder;
}

/** The options of {@link inBox}. */
export interface InBoxOptions extends GeometryOptions {
  /**
   * The property that has the geometry.
   *
   * @defaultValue None: the server takes the geometry of the feature.
   */
  readonly property?: string | Operand;
}

/** The options of {@link withinDistance} and {@link beyondDistance}. */
export interface DistanceOptions extends GeometryOptions {
  /**
   * The unit of the distance.
   *
   * @defaultValue `"m"`
   */
  readonly unit?: string;
}

/** How two geometries can be to each other. The capabilities of a server list those that it has. */
export type SpatialOperator =
  | "Equals"
  | "Disjoint"
  | "Touches"
  | "Within"
  | "Overlaps"
  | "Crosses"
  | "Intersects"
  | "Contains";

/** How two times can be to each other. The capabilities of a server list those that it has. */
export type TemporalOperator =
  | "After"
  | "Before"
  | "Begins"
  | "BegunBy"
  | "TContains"
  | "During"
  | "EndedBy"
  | "Ends"
  | "TEquals"
  | "Meets"
  | "MetBy"
  | "TOverlaps"
  | "OverlappedBy"
  | "AnyInteracts";

/** The time between two moments. */
export interface Period {
  readonly start: string | Date;
  readonly end: string | Date;
}

/** The options of {@link filterXml}. */
export interface FilterXmlOptions {
  /**
   * The namespace of each prefix in the names of properties. Servers know the prefixes that are in
   * their capabilities, so this is seldom needed.
   *
   * @defaultValue `{}`
   */
  readonly namespaces?: Readonly<Record<string, string>>;
}

/**
 * The options of {@link getFeatureXml}: those of `getFeatureUrl` of `@wfs-ts/request`, with a
 * predicate as the filter. {@link inBox} and {@link hasId} are in place of its `bbox` and `resourceIds`.
 */
export interface GetFeatureXmlOptions extends Omit<
  GetFeatureOptions,
  "axisOrder" | "bbox" | "bboxSrsName" | "filter" | "params" | "resourceIds"
> {
  /**
   * Which features to give.
   *
   * @defaultValue All of them.
   */
  readonly filter?: Predicate;
}
