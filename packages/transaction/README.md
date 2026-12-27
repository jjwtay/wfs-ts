# @wfs-ts/transaction

Writes changes to the features of an OGC WFS 2.0 (WFS-T) as XML: features from GeoJSON, and filters from [`@wfs-ts/filter`](../filter). It does not send them.

Tested with GeoServer 3.0.3, whose mistakes are [below](#geoserver). Other servers are not tested yet.

```sh
npm install @wfs-ts/transaction @wfs-ts/filter @gml-ts/geojson @gml-ts/parser @xmlez/adapter-domparser
```

```ts
import { equalTo, hasId } from "@wfs-ts/filter";
import { parseTransactionResponse } from "@wfs-ts/parser";
import { insert, insertedIds, remove, transactionXml, update } from "@wfs-ts/transaction";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const body = transactionXml(
  [
    insert(feature, { typeName: "ex:roads", namespace: "http://example.com/ex", fields }),
    update("ex:roads", { "ex:lanes": 3 }, hasId("roads.12")),
    remove("ex:roads", equalTo("ex:status", "closed")),
  ],
  domParserAdapter,
  { namespaces: { ex: "http://example.com/ex" } },
);
const answer = await fetch(postUrl, {
  method: "POST",
  headers: { "content-type": "text/xml" },
  body,
});
const response = parseTransactionResponse(await answer.text(), domParserAdapter);
insertedIds(response); // ["roads.57"]
```

`findOperation(capabilities, "Transaction")` of [`@wfs-ts/parser`](../parser) gives the `postUrl`, or `undefined` when a server takes no changes. When it refuses them, `parseTransactionResponse` throws a `ServerExceptionError`.

| Function         | What it does                                                     |
| ---------------- | ---------------------------------------------------------------- |
| `insert`         | Adds features                                                    |
| `update`         | Changes some properties of the features of a filter              |
| `replace`        | Puts a feature in the place of another one                       |
| `remove`         | Removes the features of a filter                                 |
| `transactionXml` | Writes these as one request                                      |
| `insertedIds`    | Gives the identifiers of the new features, also for one `handle` |

- **Pass the `fields`,** which `parseFeatureTypes` of [`@wfs-ts/schema`](../schema) gives. Then the properties are in the order of the schema, the geometry goes in the right one, a `Date` fits its field, and a `Polygon` is written as a `MultiPolygon` where the type wants that. Without them, pass `geometryName`.
- **A `name` and a `description`** can always be written, since GML gives them to every feature. The `fields` do not have them, also when GeoServer has columns that are called so.
- **An update of every feature has to say so:** `update("ex:roads", { "ex:lanes": 2 }, "all")`. Without a filter it throws.
- **`null`** takes a value away in `update`. In `insert` and `replace` the property is left out, or says that it has no value when it has to be there.
- **Coordinates have x, or the longitude, first,** and are degrees unless you pass their `srsName`, as in `@wfs-ts/filter`. They are not converted: a server may want those of its own system.
- **Properties with elements in them** cannot be written, such as those of INSPIRE. Locks are not there either.
- **Actions are plain objects,** typed by [`@wfs-ts/wfs20`](../wfs20). `transactionXml` also takes ones that you make, such as a `Native`.

## GeoServer

Version 3.0.3 takes all of these changes, and a request that it refuses changes nothing. But it does some things wrong without saying so. This was with a GeoPackage; other kinds of data can differ.

- **Do not use `replace` for a feature with a geometry.** GeoServer ignores the system of its coordinates, so a point in degrees gets its axes swapped. Use `update` with every property, and `null` for those that are to be gone.
- **Do not change or remove by `withinDistance`.** It ignores the unit: on a layer in degrees, 1 meter was 1 degree, and more was changed than asked for. Use `spatial` with a polygon, or `hasId`.
- **Name the property of a box:** `inBox(box, { property: "ex:geom" })`. Without it, a change fails. With it, one still fails when the type has a feature without a geometry.
- **An `update` to an empty text** stores `{}`. Use `null`, if that will do. `insert` is right.
- **Several inserts of one type** all get the `handle` of the first in the answer. The identifiers are in the order of the features.
