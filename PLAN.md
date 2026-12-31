# Plan

Typed WFS for TypeScript. Started from the [roadmap of wms-ts](https://github.com/jjwtay/wms-ts/blob/main/ROADMAP.md) on December 27, 2026. The open decisions are at the end.

## Scope

Supporting libraries for an application that comes later: what a server offers, how to ask for features, and what it answers.

- **WFS 2.0 first,** also called 2.0.0 and 2.0.2, which have the same schema. 1.1.0 is left out for now, and 1.0.0 is not planned.
- **Features are read by [`gml-ts`](https://github.com/jjwtay/gml-ts),** and converted to GeoJSON by it.
- **No fetching and no map libraries.** Requests are URLs, or text to send.
- **OGC API – Features is not a part.** It is JSON, and shares nothing with this.

## What there is already

Looked at on December 27, 2026, from their documentation and type declarations.

| Library                        | What it has                                                                  | What is different here                                                            |
| ------------------------------ | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `@camptocamp/ogc-client` 2.0.2 | A client for WFS and others, with URLs for boxes, sorting, paging and fields | No filters or changes in its URLs. It fetches                                     |
| `@stefanaki/wfs-ts` 0.1.2      | A client with all operations, filters and changes. Its name is close to ours | It fetches, with `axios` as a peer. Beyond a summary, its documents are `unknown` |
| `ol`                           | Reads and writes WFS and filters                                             | Tied to the features of OpenLayers                                                |

What is left is what the siblings have too: documents typed from the schemas, any XML adapter, nothing lost silently, and packages that can be used alone.

## Packages

| Package               | What it is                                                             | Source         |
| --------------------- | ---------------------------------------------------------------------- | -------------- |
| `@wfs-ts/wfs20`       | Types for WFS 2.0, FES 2.0 and what they use of OWS 1.1                | Generated      |
| `@wfs-ts/parser`      | Capabilities, stored queries, the counts of an answer, exceptions      | Generated core |
| `@wfs-ts/request`     | URLs for the operations that read, and the next page                   | Hand-written   |
| `@wfs-ts/filter`      | Functions that make filters, and write them as XML                     | Hand-written   |
| `@wfs-ts/schema`      | The fields of a feature type and their types, from DescribeFeatureType | Hand-written   |
| `@wfs-ts/transaction` | Insert, update, replace and delete as XML                              | Hand-written   |

## What was measured

On December 27, 2026, with `xmlez` 0.19, `@gml-ts/parser` 0.9.2, and three live servers: MapServer (its demo, and PDOK of the Netherlands) and GeoServer (nowCOAST of NOAA).

### Generating

| Schema  | Types        | Parser | Result                                                                     |
| ------- | ------------ | ------ | -------------------------------------------------------------------------- |
| WFS 2.0 | 3,517 lines  | 455 kB | Works, with 6 warnings                                                     |
| FES 2.0 | 2,333 lines  | 316 kB | Works, with 5 of them                                                      |
| OWS 1.1 | 1,541 lines  | 167 kB | Works, with 1 of them                                                      |
| 1.1.0   | 18,309 lines | none   | Two elements `FeatureCollection` clash. `kindNames` is for that; not tried |

- **WFS 2.0 does not import GML.** So its types are small, and a geometry in a filter is any XML.
- **The roadmap feared for the order in filters. It is no obstacle.** In spatial and temporal operators the types have the property and the geometry apart, and the property is written first. That is the usual order. Only a document that has the geometry first loses its order when it is read and written again, which changes the meaning of `Within` and `Contains`. Our functions never make one, so `xmlez` needs no change.

### Servers

- **All three answered** GetCapabilities, DescribeFeatureType, GetFeature, only the count (`resultType=hits`), ListStoredQueries and DescribeStoredQueries. GetPropertyValue was only asked for a field that does not exist, and all three gave an `ExceptionReport` of OWS 1.1.
- **The status of an error differs:** 400 from MapServer and 500 from GeoServer. The document tells what is wrong.
- **`@gml-ts/parser` reads their features.** It does not give `numberMatched`, `numberReturned`, `next` and `previous`, so `parser` has a function for these.
- **`numberMatched` can be `unknown`,** which it was in all answers with features from MapServer.
- **The link to the next page cannot be relied on.** GeoServer left it out after 2 of 4 features, and gave it with the last 2; MapServer left it out in a sorted answer; and in that of ArcGIS Server every `&` was `%26`. So `nextStartIndex` goes by the counts, and by the link only when the server does not count.
- **GeoServer refuses `startIndex`, also 0,** for data without a primary key, unless there is a `sortBy`. It makes up the identifiers of such features, and does not find them again.
- **The capabilities of six servers are read with nothing reported:** also of ArcGIS Server, deegree and the GeoMet of Canada. They are not fixtures, since their licenses were not looked into; `check:live` asks for them.
- **Ask for `EPSG:4326` to get GeoJSON.** The data was in EPSG:28992 and EPSG:3857, which `@gml-ts/geojson` refuses without a function that reprojects. With `srsName=urn:ogc:def:crs:EPSG::4326` the servers did that, and the features became GeoJSON with nothing else.
- **`outputFormat=application/json` is not always GeoJSON as in RFC 7946:** without `srsName`, GeoServer gave the coordinates in EPSG:3857.
- **The order of axes matters.** At PDOK, a box with latitude first found features, and the same box with longitude first found none, without an error.
- **A filter in the URL works,** as XML in `filter`: tried with `Intersects` at PDOK. Long ones have to be sent with POST.

### Filters

`check:live` sends every operator that MapServer (two), GeoServer and ArcGIS Server list, with GET and with POST, and compares the counts: those of `Intersects` and `Disjoint` have to be all features together, for example. The temporal ones were only tried at GeoServer, the only one with a time to compare.

- **MapServer accepted all that it lists,** except that `During` was not tried.
- **GeoServer refused six:** `PropertyIsNil`; `After`, `Before` and `TEquals` with a `gml:TimeInstant`, for a column of timestamps; and `BegunBy` and `EndedBy`. With a `Literal` instead, `After` works, but so does `PropertyIsGreaterThan`, which every server has. So `temporal` writes GML, as the standard has it.
- **ArcGIS Server refused `DWithin` and `Beyond`,** and its `Disjoint` finds nothing, whatever the geometry.
- **A firewall blocks filters in the URL** at nowCOAST, with status 403 and a page of HTML: those with prefixes and namespaces, but not a bare `<Filter>`, which is not valid. POST works.
- **The prefix of a feature type needs no `xmlns`** in a request, at all of them. The option `namespaces` is for others.
- **`m`, `metre`, `km` and the URI of UCUM** all work as the unit of a distance at GeoServer and MapServer.
- **Bundle size,** minified and gzipped: 5 kB for comparisons and `filterXml`, and 18 kB with `spatial`, which brings the writer of GML.
- **Several `ResourceId`** work in `Filter` itself and in `Or`, at MapServer and GeoServer.

### Fields

`check:live` reads the schemas of all types that five servers offer, and compares their fields with the properties of a feature.

- **No schema of GML is needed.** The names of its types tell which are geometries, and the documents stay small.
- **GeoServer answers with references alone** when the types are of more than one namespace. So `parseFeatureTypes` gives them, and takes several documents.
- **A set of schemas works too:** those of INSPIRE at deegree are 59 documents with 156 feature types. Nothing was missing, and reading them took 30 ms. Many of their fields are `complex`, and what is in those is not told. That can be added when somebody needs it.
- **`@xmlez/xsd` is not used.** It reads all of XML Schema, but wants `typescript` as a peer dependency, which is too much for a package for browsers.
- **GeoMet does not describe all of its types within 30 seconds.** Ask for the ones that you need.

### Changes

With `libxml2`, what `transactionXml` writes was checked against the schemas of WFS 2.0 and GML 3.2.1, and the sample schema that the OGC has with its examples of transactions.

- **Insert, update, replace and delete are valid,** and so is a `GetFeature` with most kinds of filters. The examples of the OGC were valid too, and two documents with mistakes on purpose were not.
- **The order of the properties matters:** those of a feature in another order than the schema has are not valid. So the `fields` give the order.
- **GeoServer 3.0.3 took all kinds of changes** on December 27, 2026, in a local container with a GeoPackage. `check:transactions` repeats it.
- **It makes six mistakes,** which the README of `transaction` has: the axes in a replace, the unit of a distance, a box without a property, a box when a feature has no geometry, an empty text in an update, and the handles of several inserts.
- **It leaves columns called `name` and `description` out of its schema,** since GML has them. So these two can be written although they are not in the `fields`.
- **A feature with elements in its properties,** as `RoadL_1M` of the examples, cannot be written.

## Order

1. **Types, parser and request, 0.1.0** (done)**:** `wfs20`, `parser` and `request`.
   - Done when the capabilities of the three servers are read with nothing reported that the schema has, and written back to a document that reads the same; and when the URLs that are built find features on each of them.
2. **Filters, 0.2.0** (done)**:** `filter`, with comparisons, spatial and temporal operators, logic, and identifiers. Geometries from GeoJSON, in the order of axes that the system has.
   - Done when each kind of operator that a server lists is accepted by it.
3. **Fields, 0.3.0** (done)**:** `schema`, so that an application can offer fields to filter by.
4. **Changes, 0.4.0** (done)**:** `transaction`, from GeoJSON and filters.
   - Done when a server of our own takes an insert, an update, a replace and a delete, and has the features that it should.
5. **WFS 1.1.0:** left out for now. It comes when there is a server to use that has nothing newer.

All of it was released together, as 0.1.0.

## Decisions

Made on December 27, 2026:

- **No change to `xmlez` is needed** for WFS 2.0; see above.
- **GetFeature as XML to send with POST comes with the filters,** which are what makes a URL too long.
- **`@wms-ts/epsg` has the order of axes.** It has no dependencies, and a second table would only differ from it in time.
- **Changes to data are wanted, and are written before there is a server to test them on.** They were marked as not tested until then.
- **WFS 1.1.0 is left out for now.** MapServer and GeoServer answer it, but have 2.0 too.

Made on December 31, 2026:

- **What a document lacks is filled in when the rest can be read without it,** and reported. Otherwise one missing element takes all that is around it along, such as every operator with `Conformance`. The types stay as the schema has them, so users have nothing to change. `xmlDefaults` of `xmlez` 0.22 does it, for the 13 cases in `scripts/generate/damaged-documents.ts`.
- **What the rest is about is not filled in,** such as the name of a feature type or an operator, or a corner of a box. The whole is left out, and reported.

Open:

- [ ] **Test `transaction` with a second server,** such as deegree in a local container. Never a public one.
