/** Shared public types of @wfs-ts/schema. */

/** What all fields have. */
export interface BaseField {
  /** The name of the property, without a prefix. */
  readonly name: string;
  /** The namespace of the name. Not there when the property is not in one. */
  readonly namespace?: string;
  /**
   * The name of its type, as `{namespace}name`. Not there when the type has no name, as one that is
   * written in the property itself.
   */
  readonly typeName?: string;
  /** Whether every feature has it. */
  readonly required: boolean;
  /** Whether a feature can have it more than once. */
  readonly many: boolean;
  /** Whether it can be there and say that it has no value, with `xsi:nil`. */
  readonly nillable: boolean;
  /** What the schema says about it. */
  readonly description?: string;
}

/** The kinds of values. What is none of the others, such as a year or a URL, is a `string`. */
export type ValueType = "string" | "integer" | "number" | "boolean" | "date" | "dateTime" | "time";

/** A property with a value, that a filter can compare. */
export interface ValueField extends BaseField {
  readonly type: ValueType;
  /** The only values that it can have, when the schema lists them. */
  readonly values?: readonly string[];
  /** The most characters that it can have. */
  readonly maxLength?: number;
}

/** The types of geometries, as GeoJSON calls them. */
export type GeometryType =
  | "Point"
  | "LineString"
  | "Polygon"
  | "MultiPoint"
  | "MultiLineString"
  | "MultiPolygon"
  | "GeometryCollection";

/** A property with a geometry. */
export interface GeometryField extends BaseField {
  readonly type: "geometry";
  /**
   * The type that the server announces. Not there when it can be any. Features can also have the
   * multiple of it, or a single one of a multiple.
   */
  readonly geometryType?: GeometryType;
}

/** A property that has neither a value nor a geometry. */
export interface OtherField extends BaseField {
  /**
   * `complex` when it has elements in it, and `unknown` when the schema does not tell what it has, or
   * its type is in {@link FeatureTypes.missing}.
   */
  readonly type: "complex" | "unknown";
}

/** A property of a feature type. Its `type` tells which it is. */
export type Field = ValueField | GeometryField | OtherField;

/** A kind of features, with the properties that they have. */
export interface FeatureType {
  /** The name, without a prefix. The capabilities have it with one. */
  readonly name: string;
  /** The namespace of the name. */
  readonly namespace?: string;
  /** What the schema says about it. */
  readonly description?: string;
  /**
   * The properties, in the order in which features have them. Those that GML gives to every feature,
   * such as `gml:name` and `gml:boundedBy`, are left out.
   */
  readonly fields: readonly Field[];
}

/** Another document that a schema wants. */
export interface SchemaReference {
  /** The namespace of what it has. */
  readonly namespace?: string;
  /** Where it is, as the schema has it. It can be relative to the URL of that schema. */
  readonly location: string;
}

/** What {@link parseFeatureTypes} gives. */
export interface FeatureTypes {
  readonly featureTypes: readonly FeatureType[];
  /**
   * The other documents that the schemas want, also those that were given. The ones of GML and of the
   * W3C are left out, since they are not needed.
   */
  readonly references: readonly SchemaReference[];
  /**
   * The names that no document has, as `{namespace}name`. When there are any, get the `references`,
   * and parse all documents together.
   */
  readonly missing: readonly string[];
}
