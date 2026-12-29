<h1 align="center">
  <!-- One image with its own background: a <picture> follows the color scheme of the system, which can differ from the theme of GitHub. -->
  <img src="docs/public/logo-banner.svg" alt="wfs-ts" height="120">
</h1>

Typed libraries for the OGC Web Feature Service (WFS): capabilities, requests, filters and answers. A sibling of [wms-ts](https://github.com/jjwtay/wms-ts) and [gml-ts](https://github.com/jjwtay/gml-ts).

The [documentation](https://jjwtay.github.io/wfs-ts/) has guides, what servers do differently, and the API reference. The [plan](PLAN.md) has the scope and what comes next.

| Package                                       | What it is                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| [`@wfs-ts/request`](packages/request)         | Builds the URLs of requests                                                 |
| [`@wfs-ts/filter`](packages/filter)           | Makes filters, and requests with them as XML                                |
| [`@wfs-ts/parser`](packages/parser)           | Parses capabilities, stored queries, exceptions and the counts of an answer |
| [`@wfs-ts/schema`](packages/schema)           | Reads the fields of feature types and their types                           |
| [`@wfs-ts/transaction`](packages/transaction) | Writes changes to features as XML                                           |
| [`@wfs-ts/wfs20`](packages/wfs20)             | Types for WFS 2.0 and FES 2.0                                               |

```ts
import { toGeoJson } from "@gml-ts/geojson";
import { parseGml } from "@gml-ts/parser";
import { parseResultInfo } from "@wfs-ts/parser";
import { getFeatureUrl } from "@wfs-ts/request";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const url = getFeatureUrl("https://example.com/wfs", {
  typeName: "ex:roads",
  srsName: "urn:ogc:def:crs:EPSG::4326",
  bbox: [3, 50, 7, 54],
});
const xml = await (await fetch(url)).text();
const { matched } = parseResultInfo(xml, domParserAdapter);
const { features } = toGeoJson(parseGml(xml, domParserAdapter));
```

## Development

Needs Node.js 24.

```sh
npm install
npm run generate    # types from the schemas, then the parser from the types
npm run check       # generated code, formatting, lint, types, tests, build and documentation
npm run check:live  # asks public servers
npm run check:transactions  # changes a GeoServer of its own, in Docker
```

[AGENTS.md](AGENTS.md) has the conventions. Releases are versioned with [changesets](https://github.com/changesets/changesets).

## License

[MIT](LICENSE). The XML Schemas in `schemas/` are of the Open Geospatial Consortium and keep their own terms.
