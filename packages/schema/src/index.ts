/**
 * Public API entry point for @wfs-ts/schema. Re-exports only.
 */
export { parseFeatureTypes } from "./internal/parse-feature-types.js";
export type {
  BaseField,
  FeatureType,
  FeatureTypes,
  Field,
  GeometryField,
  GeometryType,
  OtherField,
  SchemaReference,
  ValueField,
  ValueType,
} from "./types.js";
