/** Bundles every library for the browser, for one job at a time. Writes `results/size.json`. */
import { writeFileSync } from "node:fs";
import process from "node:process";
import { gzipSync } from "node:zlib";

import { build } from "esbuild";

const adapter = 'import { domParserAdapter as a } from "@xmlez/adapter-domparser";';

const ENTRIES = {
  "capabilities: wfs-ts": `${adapter} import { parseCapabilities } from "@wfs-ts/parser"; globalThis.f = (x) => parseCapabilities(x, a);`,
  "capabilities: ol, with ol-wfs-capabilities": `import C from "ol-wfs-capabilities"; globalThis.f = (x) => new C().read(x);`,
  "capabilities: loaders.gl": `import { _WFSCapabilitiesLoader as L } from "@loaders.gl/ogc/wfs/bundled"; globalThis.f = (x) => L.parseTextSync(x);`,
  "capabilities: ogc-client, only WFS": `import { WfsEndpoint } from "@camptocamp/ogc-client"; globalThis.f = WfsEndpoint;`,
  "capabilities: honua": `import { HonuaClient, wfs } from "@honua/sdk-js/honua"; globalThis.f = [HonuaClient, wfs];`,
  "schemas: wfs-ts": `${adapter} import { parseFeatureTypes } from "@wfs-ts/schema"; globalThis.f = (x) => parseFeatureTypes(x, a);`,
  "schemas: ol-describe-feature-type": `import D from "ol-describe-feature-type"; globalThis.f = (x) => new D().readFormatted(x);`,
  "URLs: wfs-ts": `import { getFeatureUrl } from "@wfs-ts/request"; globalThis.f = getFeatureUrl;`,
  "XML with filters: wfs-ts": `${adapter} import * as F from "@wfs-ts/filter"; globalThis.f = [a, F];`,
  "XML with filters: ol": `import W from "ol/format/WFS.js"; import G from "ol/format/GML32.js"; import * as F from "ol/format/filter.js"; globalThis.f = [W, G, F];`,
  "XML with filters: geo-xml, without geometry": `import * as F from "@geo-xml/fes-2"; globalThis.f = F;`,
  "XML with filters: stefanaki, all of it": `import * as F from "@stefanaki/wfs-ts"; globalThis.f = F;`,
  "transactions: wfs-ts": `${adapter} import * as T from "@wfs-ts/transaction"; import { hasId } from "@wfs-ts/filter"; globalThis.f = [a, T, hasId];`,
  "transactions: ol": `import W from "ol/format/WFS.js"; import G from "ol/format/GML32.js"; import F from "ol/Feature.js"; globalThis.f = [W, G, F];`,
  "transactions: geo-xml": `import * as T from "@geo-xml/wfs-t-2/dist/index.js"; import { idFilter } from "@geo-xml/fes-2"; import { geometry } from "geojson-to-gml-3"; globalThis.f = [T, idFilter, geometry];`,
};
const sizes = {};
await Promise.all(
  Object.entries(ENTRIES).map(async ([name, contents]) => {
    try {
      const { outputFiles } = await build({
        stdin: { contents, resolveDir: process.cwd() },
        bundle: true,
        minify: true,
        format: "esm",
        platform: "browser",
        write: false,
        logLevel: "silent",
        outdir: "bundle",
      });
      const script = outputFiles.find(({ path }) => path.endsWith(".js"));
      sizes[name] = gzipSync(script.contents, { level: 9 }).length;
    } catch (error) {
      sizes[name] = `error: ${error.message.slice(0, 200).replaceAll("\n", " ")}`;
    }
  }),
);
const inOrder = Object.fromEntries(Object.keys(ENTRIES).map((name) => [name, sizes[name]]));
for (const [name, size] of Object.entries(inOrder)) {
  const text = typeof size === "number" ? `${(size / 1000).toFixed(1)} KB gzip` : size;
  console.log(name.padEnd(46), text);
}
writeFileSync("results/size.json", JSON.stringify(inOrder));
