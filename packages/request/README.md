# @wfs-ts/request

Builds the URLs of requests to an OGC WFS 2.0 server. It does not send them. [`@wfs-ts/parser`](../parser) and [`@gml-ts/parser`](https://github.com/jjwtay/gml-ts) read the answers.

```sh
npm install @wfs-ts/request
```

```ts
import { getFeatureUrl } from "@wfs-ts/request";

const url = getFeatureUrl("https://example.com/wfs", {
  typeName: "ex:roads",
  srsName: "urn:ogc:def:crs:EPSG::4326", // for GeoJSON
  bbox: [3, 50, 7, 54], // west, south, east, north
  sortBy: ["name"],
  count: 100,
});
```

| Function                                           | Request                                                        |
| -------------------------------------------------- | -------------------------------------------------------------- |
| `getCapabilitiesUrl`                               | GetCapabilities                                                |
| `describeFeatureTypeUrl`                           | DescribeFeatureType: the schema of feature types               |
| `getFeatureUrl`                                    | GetFeature, and only their number with `hitsOnly`              |
| `getPropertyValueUrl`                              | GetPropertyValue: the values of one property                   |
| `listStoredQueriesUrl`, `describeStoredQueriesUrl` | ListStoredQueries and DescribeStoredQueries                    |
| `storedQueryUrl`                                   | GetFeature with a stored query                                 |
| `boxInAxisOrder`                                   | None: it gives a box as WFS wants it, for requests of your own |
| `nextStartIndex`                                   | None: it gives the `startIndex` of the next page               |

- **A box is always west, south, east, north.** The order in the URL is that of the axes of the system, from [`@wms-ts/epsg`](https://github.com/jjwtay/wms-ts). With the wrong order, a server finds nothing and does not say why. So a system that is not known throws an `UnknownAxisOrderError`, until you pass `axisOrder`.
- **`bbox`, `filter` and `resourceIds` exclude each other.** `filter` is a `<Filter>` of FES 2.0 as XML, which [`@wfs-ts/filter`](../filter) makes.
- **One feature type for each request.** WFS takes a list as a join.
- **Parameters that WFS does not have,** such as `map` or `CQL_FILTER`, go in `params`.

## Pages

```ts
const options = { typeName: "ex:roads", sortBy: ["ex:id"], count: 1000, startIndex: 0 };
const info = parseResultInfo(xml, adapter); // of @wfs-ts/parser, for the answer to getFeatureUrl(url, options)
nextStartIndex(options, info); // 1000, or undefined after the last page
```

- **Do not follow the link to the next page.** Of four servers, GeoServer left it out when there were more features and gave it when there were none, MapServer left it out in a sorted answer, and that of ArcGIS Server was broken. `nextStartIndex` goes by the counts.
- **GeoServer wants a `sortBy`** for a `startIndex`, also for 0, when the data has no primary key. The identifiers of such features are made up, and the server does not find them again.
- **Not every server can sort.** MapServer cannot for some kinds of data, and says so in an exception.
