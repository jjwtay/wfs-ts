/** What the API reference is made of: the packages, their exports and doc comments. */

/** An entry point of a package to document: where it is, and what its page has. */
export interface ApiPackageEntry {
  /** What it is imported as, such as `@wfs-ts/awc-parser/metar`. */
  readonly name: string;
  /** The page's file name under `docs/api/`, such as `awc-parser-metar`. */
  readonly slug: string;
  /** The package directory, relative to the repository root. */
  readonly dir: string;
  /**
   * The module of the entry point, relative to `dir`.
   *
   * @defaultValue `"src/index.ts"`
   */
  readonly file?: string;
  /**
   * What the page starts with.
   *
   * @defaultValue The `description` from the `package.json`.
   */
  readonly description?: string;
  /**
   * Whether the page has an export.
   *
   * @defaultValue All are listed.
   */
  readonly isListed?: (entry: ApiExport) => boolean;
  /**
   * Sections for exports declared in particular files (relative to `dir`),
   * listed after the usual Functions, Classes, Constants, Interfaces and Types.
   */
  readonly categories?: Readonly<Record<string, string>>;
}

/** A doc comment as written: its text before the first tag, and its tags. */
export interface ApiDoc {
  /** The description, in Markdown with TSDoc inline tags such as `{@link}`. */
  readonly summary: string;
  /** Block tags in order, such as `{ name: "param", text: "a - The first number." }`. */
  readonly tags: readonly ApiTag[];
}

/** A block tag of a doc comment, without its `@`. */
export interface ApiTag {
  readonly name: string;
  readonly text: string;
}

/** A property, method or constructor of an exported interface or class. */
export interface ApiMember {
  readonly name: string;
  /** The member as declared, without its doc comment and trailing `;`. */
  readonly signature: string;
  readonly doc: ApiDoc;
}

/** What kind of declaration an export is. */
export type ApiExportKind = "function" | "class" | "variable" | "interface" | "type";

/** One export of a package's entry point. */
export interface ApiExport {
  readonly name: string;
  readonly kind: ApiExportKind;
  /** A section name from {@link ApiPackageEntry.categories}, if any. */
  readonly category?: string;
  /** The declaration without its body, doc comments or `export` keyword. */
  readonly signature: string;
  readonly doc: ApiDoc;
  /** Own members of an interface or class, in source order; public ones only. */
  readonly members: readonly ApiMember[];
  /** Where it is declared: a path relative to the repository root, and a 1-based line. */
  readonly source: { readonly file: string; readonly line: number };
}

/** The documented API of an entry point. */
export interface ApiPackage {
  readonly name: string;
  readonly slug: string;
  /** What the page starts with. */
  readonly description: string;
  readonly exports: readonly ApiExport[];
}

/** Options for {@link extractApi}. */
export interface ExtractApiOptions {
  /** The repository root, whose `tsconfig.json` gives the compiler options. */
  readonly root: string;
}

/** Options for {@link renderApiPage}. */
export interface RenderApiOptions {
  /** The GitHub repository URL, for links to the source. */
  readonly repository: string;
  /** The branch the source links point at. Defaults to `main`. */
  readonly branch?: string;
}
