/** Shared public types of @wfs-ts/parser. */
import type { XmlReadReport } from "@xmlez/adapter";

/** The options of the functions that parse a document. */
export interface ParseOptions {
  /**
   * What happens with content that does not fit the types. `"report"` leaves it out, tells
   * `onReport` and reads on. `"throw"` throws an `XmlDataError` at the first error, and the whole
   * document is lost.
   *
   * Some of what WFS requires is filled in with `"report"` when it is missing, since the rest can be
   * read without it: the name and the contact of a provider, the type of a service, the conformance,
   * operands and operators of filters, the types of functions and their arguments, the type of a
   * parameter of a stored query, the code of an exception, and the summary of a transaction. It is
   * empty then, or `"NoApplicableCode"` for the code, and `onReport` gets the reason `"defaultUsed"`.
   *
   * With either, an element that WFS does not have is left out, and a document that is not XML, or
   * lacks something that its root element needs, throws.
   *
   * @defaultValue `"report"`
   */
  readonly errors?: "report" | "throw";
  /**
   * Is called for all that the document has and the result does not, such as the elements that a
   * server adds, or a value that cannot be read. An error that it throws stops the parsing.
   *
   * @defaultValue None: such content is left out without a sign.
   */
  readonly onReport?: (report: XmlReadReport) => void;
}

/** The name of an operation of WFS 2.0. */
export type OperationName =
  | "GetCapabilities"
  | "DescribeFeatureType"
  | "GetFeature"
  | "GetPropertyValue"
  | "ListStoredQueries"
  | "DescribeStoredQueries"
  | "CreateStoredQuery"
  | "DropStoredQuery"
  | "LockFeature"
  | "GetFeatureWithLock"
  | "Transaction";

/** Where a server takes an operation; see {@link findOperation}. */
export interface Operation {
  /** The URL for `GET`, to which the parameters are added. */
  readonly getUrl?: string;
  /** The URL for `POST`, to which a document is sent. */
  readonly postUrl?: string;
  /** The formats that the server can answer with, in its order. Empty when it names none. */
  readonly formats: readonly string[];
}

/** What an answer to GetFeature says about itself; see {@link parseResultInfo}. */
export interface ResultInfo {
  /** When the server made the answer, as it writes it. */
  readonly timeStamp?: string;
  /** How many features fit the request in all. Not there when the server does not know. */
  readonly matched?: number;
  /** How many of them are in this answer. */
  readonly returned?: number;
  /**
   * The link to the next features. Not every server gives it when there are more, some do when there
   * are none, and those of ArcGIS Server have been seen broken: `nextStartIndex` of
   * `@wfs-ts/request` goes by the counts.
   */
  readonly next?: string;
  /** The link to the features before these. */
  readonly previous?: string;
}
