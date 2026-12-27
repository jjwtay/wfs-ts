/** Shared public types of @wfs-ts/transaction. */
import type { GeometryOptions } from "@wfs-ts/filter";
import type { Field } from "@wfs-ts/schema";
import type { TransactionType } from "@wfs-ts/wfs20";

/**
 * One change: an element of WFS 2.0, typed by `@wfs-ts/wfs20`. The functions of this package make
 * them, and {@link transactionXml} writes them.
 */
export type Action = NonNullable<TransactionType["AbstractTransactionAction"]>[number];

/** The options of every action. */
export interface ActionOptions {
  /** A name for the action, with which the server tells what it did or could not do. */
  readonly handle?: string;
}

/** The options of {@link update}. */
export interface UpdateOptions extends ActionOptions, GeometryOptions {
  /**
   * The fields of the feature type, from `parseFeatureTypes` of `@wfs-ts/schema`. With them a property
   * that is not one of them throws, a `Date` is written as the type of its field wants it, and a single
   * geometry is written as one of several where the type wants these.
   *
   * @defaultValue None: the properties are written as they are.
   */
  readonly fields?: readonly Field[];
}

/** The options of {@link insert} and {@link replace}. */
export interface FeatureOptions extends UpdateOptions {
  /** The name of the feature type, as the capabilities have it, such as `ex:roads`. */
  readonly typeName: string;
  /** The namespace of that name, which is also that of the properties. */
  readonly namespace: string;
  /**
   * The name of the property that has the geometry, without a prefix.
   *
   * @defaultValue The first one of `fields` that has a geometry. Without `fields`, a feature that has a
   * geometry needs it.
   */
  readonly geometryName?: string;
  /**
   * The fields of the feature type, as for {@link UpdateOptions}. With them the properties are also
   * written in the order of the schema, which a server can insist on.
   *
   * @defaultValue None: the properties are written as they are, and then the geometry.
   */
  readonly fields?: readonly Field[];
}

/** The options of {@link transactionXml}. */
export interface TransactionXmlOptions {
  /**
   * The version of WFS: `2.0.0` or `2.0.2`.
   *
   * @defaultValue `"2.0.0"`
   */
  readonly version?: string;
  /**
   * The namespace of each prefix in the names of feature types and properties, in filters and in
   * {@link update}. Features have theirs already.
   *
   * @defaultValue `{}`
   */
  readonly namespaces?: Readonly<Record<string, string>>;
}
