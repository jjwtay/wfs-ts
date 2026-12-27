# @wfs-ts/wfs20

TypeScript types for OGC WFS 2.0: capabilities, requests, stored queries, transactions and exceptions, with the filters of FES 2.0. They are generated from the schemas of the OGC, with their documentation, and have no code.

```sh
npm install @wfs-ts/wfs20
```

```ts
import type { FeatureTypeType, WFSCapabilities } from "@wfs-ts/wfs20";

const namesOf = ({ FeatureTypeList }: WFSCapabilities): string[] =>
  (FeatureTypeList?.FeatureType ?? []).map(({ Name }: FeatureTypeType) => Name);
```

[`@wfs-ts/parser`](../parser) reads and writes the documents. A geometry in a filter is any XML in these types, since WFS 2.0 does not say which version of GML it has. [`gml-ts`](https://github.com/jjwtay/gml-ts) has types for GML.
