import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { API_PACKAGES, PACKAGE_PAGES } from "../scripts/api.ts";
import { ROOT } from "./sample.ts";

interface Manifest {
  readonly name: string;
  readonly private?: boolean;
  readonly exports: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

const published = readdirSync(path.join(ROOT, "packages"))
  .map((directory) => ({
    directory,
    manifest: JSON.parse(
      readFileSync(path.join(ROOT, "packages", directory, "package.json"), "utf8"),
    ) as Manifest,
  }))
  .filter(({ manifest }) => manifest.private !== true);

const byName = (a: { readonly name: string }, b: { readonly name: string }) =>
  a.name.localeCompare(b.name);

describe("the pages of the reference", () => {
  it("cover every entry point of every package that is published", () => {
    const entryPoints = published.flatMap(({ directory, manifest }) =>
      Object.entries(manifest.exports).map(([entry, conditions]) => ({
        name: path.posix.join(manifest.name, entry),
        file: path.posix.join("packages", directory, conditions["@wfs-ts/source"] ?? ""),
      })),
    );
    const pages = API_PACKAGES.map(({ name, dir, file = "src/index.ts" }) => ({
      name,
      file: path.posix.join(dir, file),
    }));
    expect(pages.toSorted(byName)).toEqual(entryPoints.toSorted(byName));
    expect(new Set(API_PACKAGES.map(({ slug }) => slug)).size).toBe(API_PACKAGES.length);
  });

  it("belong to a page for each package", () => {
    expect(PACKAGE_PAGES.toSorted()).toEqual(
      published.map(({ directory }) => directory).toSorted(),
    );
  });
});
