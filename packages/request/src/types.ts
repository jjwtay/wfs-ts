/** Shared public types of @wfs-ts/request. */
import type { AxisOrder } from "@wms-ts/epsg";

/** The URL of a server or an operation: a string, or a `URL` object. It can be relative. */
export type BaseUrl = string | { readonly href: string };

/** A version of WFS that a request can have. */
export type WfsVersion = "2.0.0" | "2.0.2";

/**
 * A box as `[west, south, east, north]`, in the units of the coordinate reference system. It has this
 * order for every one of them, whatever the order of its axes.
 */
export type BoundingBox = readonly [west: number, south: number, east: number, north: number];

/** What every request can have. */
export interface RequestOptions {
  /**
   * The version of WFS. Servers call it `2.0.0`, also those that have the corrections of 2.0.2.
   *
   * @defaultValue `"2.0.0"`
   */
  readonly version?: WfsVersion;
  /**
   * Parameters that WFS does not have, such as `map` or `CQL_FILTER`. One with the name of a
   * parameter of the request, whatever its case, is written in its place.
   *
   * @defaultValue `{}`
   */
  readonly params?: Readonly<Record<string, string | number | boolean>>;
}

/** The options of {@link getCapabilitiesUrl}. */
export interface GetCapabilitiesOptions extends RequestOptions {
  /**
   * The parts to give, such as `FeatureTypeList`. A server can give all of them nevertheless.
   *
   * @defaultValue All of them.
   */
  readonly sections?: readonly string[];
  /**
   * The `updateSequence` of the capabilities that you have. A server that has no newer ones can
   * answer without them.
   *
   * @defaultValue None: the server gives its capabilities.
   */
  readonly updateSequence?: string;
}

/** The options of {@link describeFeatureTypeUrl}. */
export interface DescribeFeatureTypeOptions extends RequestOptions {
  /**
   * The `Name` of each feature type, as the capabilities have it.
   *
   * @defaultValue All feature types.
   */
  readonly typeNames?: readonly string[];
  /**
   * The format of the schema.
   *
   * @defaultValue None: the server gives an XML Schema for GML 3.2.
   */
  readonly outputFormat?: string;
}

/** Which part of the features to give. */
export interface PageOptions {
  /**
   * How many features to give at most. A server can have a lower limit of its own, which is the
   * constraint `CountDefault` in its capabilities.
   *
   * @defaultValue None: the server gives as many as it wants to.
   */
  readonly count?: number;
  /**
   * How many features to leave out before the first one; see {@link nextStartIndex}. GeoServer
   * can refuse it, also 0, without a `sortBy`.
   *
   * @defaultValue None: the server starts at the first one.
   */
  readonly startIndex?: number;
}

/** A property to sort by. */
export interface SortProperty {
  /** The name of the property. */
  readonly property: string;
  /**
   * Whether the largest comes first.
   *
   * @defaultValue `false`
   */
  readonly descending?: boolean;
}

/** Which features of a type to give. */
export interface QueryOptions extends RequestOptions, PageOptions {
  /** The `Name` of the feature type, as the capabilities have it: `"ex:roads"`. */
  readonly typeName: string;
  /**
   * The coordinate reference system of the answer, as the capabilities have it. With
   * `urn:ogc:def:crs:EPSG::4326`, `@gml-ts/geojson` needs no function that reprojects.
   *
   * @defaultValue None: the server takes the `DefaultCRS` of the feature type.
   */
  readonly srsName?: string;
  /**
   * The box to look in, as `[west, south, east, north]`. Not together with `filter` or `resourceIds`:
   * a filter can have a box.
   *
   * @defaultValue None: features are given wherever they are.
   */
  readonly bbox?: BoundingBox;
  /**
   * The coordinate reference system of `bbox`, which is written with it.
   *
   * @defaultValue `srsName`, or without one `urn:ogc:def:crs:EPSG::4326`: degrees.
   */
  readonly bboxSrsName?: string;
  /**
   * The order of the axes of the system of `bbox`, in which it is written.
   *
   * @defaultValue That of {@link axisOrderOf}. When it does not know the system, an
   * {@link UnknownAxisOrderError} is thrown.
   */
  readonly axisOrder?: AxisOrder;
  /**
   * A `<Filter>` of FES 2.0, as XML. Servers and proxies limit the length of a URL.
   *
   * @defaultValue None: all features are given.
   */
  readonly filter?: string;
  /**
   * The identifiers of the features to give, which is the `gml:id` of each.
   *
   * @defaultValue None: all features are given.
   */
  readonly resourceIds?: readonly string[];
  /**
   * The properties to sort by, the first one first. Not every server can sort.
   *
   * @defaultValue None: the order is that of the server.
   */
  readonly sortBy?: readonly (string | SortProperty)[];
  /**
   * The namespace of each prefix in the names of the request. Servers know the prefixes that are in
   * their capabilities, so this is seldom needed.
   *
   * @defaultValue `{}`
   */
  readonly namespaces?: Readonly<Record<string, string>>;
  /**
   * The format of the answer, as the capabilities have it.
   *
   * @defaultValue None: the server gives GML 3.2.
   */
  readonly outputFormat?: string;
}

/** The options of {@link getFeatureUrl}. */
export interface GetFeatureOptions extends QueryOptions {
  /**
   * The properties to give. A server adds those that its schema requires.
   *
   * @defaultValue All of them.
   */
  readonly propertyNames?: readonly string[];
  /**
   * Whether to give only the number of features, and none of them.
   *
   * @defaultValue `false`
   */
  readonly hitsOnly?: boolean;
}

/** The options of {@link getPropertyValueUrl}. */
export interface GetPropertyValueOptions extends QueryOptions {
  /** The property to give the values of: its name, or a path of XPath. */
  readonly valueReference: string;
}

/** The options of {@link describeStoredQueriesUrl}. */
export interface DescribeStoredQueriesOptions extends RequestOptions {
  /**
   * The `id` of each query.
   *
   * @defaultValue All of them.
   */
  readonly ids?: readonly string[];
}

/** The options of {@link storedQueryUrl}. */
export interface StoredQueryOptions extends RequestOptions, PageOptions {
  /** The `id` of the query. */
  readonly id: string;
  /**
   * The values of its parameters, by their name.
   *
   * @defaultValue `{}`
   */
  readonly parameters?: Readonly<Record<string, string | number | boolean>>;
  /**
   * The format of the answer, as the capabilities have it.
   *
   * @defaultValue None: the server gives GML 3.2.
   */
  readonly outputFormat?: string;
}

/** What an answer says about itself, as `parseResultInfo` of `@wfs-ts/parser` gives it. */
export interface PageInfo {
  /** How many features fit the request in all, when the server knows. */
  readonly matched?: number;
  /** How many of them are in the answer. */
  readonly returned?: number;
  /** The link to the next features. */
  readonly next?: string;
}
