# Introduction

wfs-ts is a set of TypeScript packages for version 2.0 of the Web Feature Service (WFS) of the OGC.
With it, a server gives the features of a map themselves, and not an image of them. GeoServer,
MapServer, ArcGIS Server, deegree and others have it.

| Package                                        | What it is                                                |
| ---------------------------------------------- | --------------------------------------------------------- |
| [`@wfs-ts/request`](/packages/request)         | Builds the URLs of requests                               |
| [`@wfs-ts/filter`](/packages/filter)           | Makes filters, and requests with them as XML              |
| [`@wfs-ts/parser`](/packages/parser)           | Reads capabilities, stored queries, exceptions and counts |
| [`@wfs-ts/schema`](/packages/schema)           | Reads the fields of feature types                         |
| [`@wfs-ts/transaction`](/packages/transaction) | Writes changes to features as XML                         |
| [`@wfs-ts/wfs20`](/packages/wfs20)             | Types for WFS 2.0 and FES 2.0                             |

## What it does not do

- **Send requests.** You get URLs and texts, and give the answers to a parser.
- **Read the features.** [gml-ts](https://jjwtay.github.io/gml-ts/) does that, and converts them to
  GeoJSON.
- **WFS 1.1.0 and older.** Most servers have 2.0 too. Only exceptions are read in all versions.

Next: [Getting started](/guide/getting-started).
