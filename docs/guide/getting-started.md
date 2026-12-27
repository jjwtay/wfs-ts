# Getting started

```sh
npm install @wfs-ts/request @wfs-ts/parser @gml-ts/parser @gml-ts/geojson @xmlez/adapter-sax
```

This gets the first five provinces of the Netherlands from a public server:

```ts
import { toGeoJson } from "@gml-ts/geojson";
import { parseGml } from "@gml-ts/parser";
import { parseResultInfo } from "@wfs-ts/parser";
import { getFeatureUrl } from "@wfs-ts/request";
import { saxAdapter } from "@xmlez/adapter-sax";

const url = getFeatureUrl("https://service.pdok.nl/cbs/gebiedsindelingen/2024/wfs/v1_0", {
  typeName: "gebiedsindelingen:provincie_gegeneraliseerd",
  srsName: "urn:ogc:def:crs:EPSG::4326", // degrees, for GeoJSON
  count: 5,
});
const xml = await (await fetch(url)).text();

const { returned } = parseResultInfo(xml, saxAdapter); // throws when the server answers with an error
const { features } = toGeoJson(parseGml(xml, saxAdapter));
console.log(
  returned,
  features.map(({ properties }) => properties?.["statnaam"]),
);
```

- **In a web page,** use `domParserAdapter` of `@xmlez/adapter-domparser`, which needs no parser of
  its own.
- **Ask for degrees** with `srsName`, as above. Otherwise you get the system of the data, which
  GeoJSON does not have.
- **For many features,** go through [the pages](/packages/request#pages).

## What a server has

The capabilities tell which types of features there are, and what the server can do:

```ts
import { findOperation, parseCapabilities } from "@wfs-ts/parser";
import { getCapabilitiesUrl } from "@wfs-ts/request";

const capabilities = parseCapabilities(
  await (await fetch(getCapabilitiesUrl(server))).text(),
  saxAdapter,
);
capabilities.FeatureTypeList?.FeatureType.map(({ Name }) => Name);
findOperation(capabilities, "Transaction"); // undefined when it takes no changes
```

[`@wfs-ts/schema`](/packages/schema) then tells which fields such a type has.

Next: [Filters](/guide/filters), and [what servers do](/guide/servers).
