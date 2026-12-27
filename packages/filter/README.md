# @wfs-ts/filter

Makes the filters of OGC WFS 2.0 (FES 2.0) with plain functions, takes geometries as GeoJSON, and writes them as XML, alone or in a request.

```sh
npm install @wfs-ts/filter @gml-ts/geojson @gml-ts/parser @xmlez/adapter-domparser
```

```ts
import { and, atLeast, filterXml, getFeatureXml, like, spatial } from "@wfs-ts/filter";
import { getFeatureUrl } from "@wfs-ts/request";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const filter = and(
  atLeast("ex:lanes", 2),
  like("ex:name", "A*"),
  spatial("Within", "ex:geom", polygon), // GeoJSON
);

// In a URL, when it is short:
const url = getFeatureUrl("https://example.com/wfs", {
  typeName: "ex:roads",
  filter: filterXml(filter, domParserAdapter),
});

// Or as XML to send, of any length:
const body = getFeatureXml({ typeName: "ex:roads", filter, count: 100 }, domParserAdapter);
await fetch(postUrl, { method: "POST", headers: { "content-type": "text/xml" }, body });
```

Any adapter of `@xmlez` works. `findOperation(capabilities, "GetFeature")` of [`@wfs-ts/parser`](../parser) gives the `postUrl`.

| Functions                                                               | What they are                                         |
| ----------------------------------------------------------------------- | ----------------------------------------------------- |
| `equalTo`, `notEqualTo`, `lessThan`, `atMost`, `greaterThan`, `atLeast` | Comparisons with a string, number, boolean or `Date`  |
| `between`, `isNull`, `isNil`                                            | A range, and properties without a value               |
| `like`, `likeText`                                                      | Patterns with `*` and `?`, and text of a user in them |
| `spatial`, `inBox`, `withinDistance`, `beyondDistance`                  | Geometries                                            |
| `temporal`                                                              | Times: a moment, or a period                          |
| `hasId`                                                                 | Identifiers                                           |
| `and`, `or`, `not`                                                      | Logic                                                 |
| `property`, `call`                                                      | Another property, or a function of the server         |
| `filterXml`, `getFeatureXml`                                            | Write a filter, or a request with one                 |

- **The feature comes first.** `spatial("Contains", "ex:geom", point)` finds features that contain the point.
- **Coordinates have x, or the longitude, first,** as in GeoJSON, and are degrees unless you pass their `srsName`. They are not converted, only written in the order of the axes of that system. One whose order is not known throws an `UnknownAxisOrderError` of `@wfs-ts/request`, until you pass `axisOrder`.
- **Filters are plain objects,** typed by [`@wfs-ts/wfs20`](../wfs20). They can be compared, stored and sent as JSON.
- **For requests of your own** there are `filterOf`, `geometryElement` and `finishedAdapter`, which `@wfs-ts/transaction` uses too.

## What servers do

The capabilities list the operators of a server, in `Filter_Capabilities`. Some are listed and do not work:

- **For a time, `greaterThan` and `lessThan` with a `Date` are safer** than `temporal`. The GeoServer that was tried refused `After`, `Before` and `TEquals` for a column of timestamps, but took `During`. MapServer lists only `During`, and ArcGIS Server none.
- **A distance can be in another unit than you ask for.** For a GeoPackage, GeoServer 3.0.3 took the number in the unit of the layer, such as degrees. Try it before you rely on it.
- **ArcGIS Server** lists `DWithin` and `Beyond` and refuses both. Its `Disjoint` finds nothing: use `not(spatial("Intersects", …))`.
- **A firewall can block XML in a URL,** as that of NOAA does, with an HTML page as the answer. Send `getFeatureXml` instead.
- **MapServer refuses an identifier** that is not of the feature type, instead of finding nothing.
