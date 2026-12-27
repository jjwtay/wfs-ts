import { describe, expect, it } from "vitest";

import { usePackageImport } from "../generate/package-import.ts";

describe("usePackageImport", () => {
  it("replaces the relative import of the types module with the package name", () => {
    const code =
      'import type * as $wms130 from "../../../wms130/src/generated/wms130.js";\nexport {};\n';
    expect(
      usePackageImport(code, "../../../wms130/src/generated/wms130.js", "@avwx-ts/awc/metar"),
    ).toBe('import type * as $wms130 from "@avwx-ts/awc/metar";\nexport {};\n');
  });

  it("throws when the import is missing", () => {
    expect(() => usePackageImport("export {};\n", "./types.js", "@avwx-ts/awc/metar")).toThrow(
      /expected exactly one import of "\.\/types\.js", found 0/,
    );
  });

  it("throws when the import appears more than once", () => {
    const line = 'import type * as $a from "./types.js";\n';
    expect(() => usePackageImport(line + line, "./types.js", "@avwx-ts/awc/metar")).toThrow(
      /found 2/,
    );
  });
});
