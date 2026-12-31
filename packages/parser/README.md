# @wfs-ts/parser

Parses the documents of an OGC WFS 2.0 server: capabilities, stored queries, exceptions, and what an answer says about its features. It also writes capabilities. The features themselves are read by [`@gml-ts/parser`](https://github.com/jjwtay/gml-ts), and the URLs come from [`@wfs-ts/request`](../request).

```sh
npm install @wfs-ts/parser @xmlez/adapter-domparser
```

The adapter parses the XML: `@xmlez/adapter-domparser` in browsers, or `@xmlez/adapter-sax` and `@xmlez/adapter-fast-xml-parser` anywhere.

```ts
import { findOperation, parseCapabilities } from "@wfs-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const capabilities = parseCapabilities(xml, domParserAdapter);
capabilities.FeatureTypeList?.FeatureType.map(({ Name }) => Name); // ["ex:roads"]
findOperation(capabilities, "GetFeature"); // { getUrl, postUrl, formats }
```

| Function                                             | What it does                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| `parseCapabilities`, `buildCapabilities`             | The capabilities of WFS 2.0.0 and 2.0.2                            |
| `findOperation`                                      | Where a server takes an operation, and in which formats it answers |
| `parseResultInfo`                                    | How many features an answer has, and how many there are            |
| `parseStoredQueries`, `parseStoredQueryDescriptions` | The queries that a server has ready                                |
| `parseException`                                     | The exceptions of WFS 2.0, 1.1.0 and 1.0.0, in one form            |

## What is left out

An element that WFS does not have, or a value that cannot be read, is left out. `onReport` is told of each. With `errors: "throw"`, the first value that cannot be read throws instead.

## What is filled in

A document can lack something that WFS requires. When the rest can be read without it, it is filled in and the rest is kept. `onReport` is told, with the reason `defaultUsed`:

| Missing                                                                                          | Filled in          |
| ------------------------------------------------------------------------------------------------ | ------------------ |
| `ServiceType`, `ProviderName` or `ServiceContact`                                                | An empty one       |
| `Conformance`, `GeometryOperands`, `SpatialOperators`, `TemporalOperands` or `TemporalOperators` | An empty list      |
| `Returns` of a function, `Type` of an argument, or the `type` of a parameter of a stored query   | An empty text      |
| `exceptionCode` of an exception                                                                  | `NoApplicableCode` |
| `TransactionSummary`                                                                             | One without counts |

So an empty list of operators can mean that the server does not say which it has. With `errors: "throw"`, nothing is filled in. `buildCapabilities` writes what was filled in, which is not always valid by the schema.

## Errors of the server

A server can answer any request with an exception, and the HTTP status is not the same for all of them. So the functions throw a `ServerExceptionError` for one, with what the server says. `parseCapabilities` throws an `UnsupportedVersionError` for another version of WFS.

## Features

```ts
import { toGeoJson } from "@gml-ts/geojson";
import { parseGml } from "@gml-ts/parser";
import { parseResultInfo } from "@wfs-ts/parser";

const { matched, returned } = parseResultInfo(xml, domParserAdapter); // throws an exception of the server
const { features } = toGeoJson(parseGml(xml, domParserAdapter));
```

- `parseResultInfo` only parses the start of the document, so it takes no time for a large one.
- `matched` is not there when the server does not know it, which many answers of MapServer have.
- The stored query `GetFeatureById` gives a feature alone, for which `parseResultInfo` throws an `XmlDataError`. `parseGml` reads it.
