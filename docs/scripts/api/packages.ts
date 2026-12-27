/** Which packages the site documents, and where their source is linked. */
import type { ApiPackageEntry } from "./model.ts";

/** The packages with a page under `packages/` and one in the reference, in the order of the sidebar. */
export const PACKAGE_PAGES: readonly string[] = [
  "request",
  "filter",
  "parser",
  "schema",
  "transaction",
  "wfs20",
];

/** The entry points that the site documents: one for each package. */
export const API_PACKAGES: readonly ApiPackageEntry[] = PACKAGE_PAGES.map((name) => ({
  name: `@wfs-ts/${name}`,
  slug: name,
  dir: `packages/${name}`,
}));

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/wfs-ts";
