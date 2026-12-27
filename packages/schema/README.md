# @wfs-ts/schema

Reads which fields the features of an OGC WFS have, from the answer to DescribeFeatureType: their names, whether they are texts, numbers, times or geometries, and the values that they can have. An application can offer them to filter by.

```sh
npm install @wfs-ts/schema @xmlez/adapter-domparser
```

```ts
import { describeFeatureTypeUrl } from "@wfs-ts/request";
import { parseFeatureTypes } from "@wfs-ts/schema";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const url = describeFeatureTypeUrl("https://example.com/wfs", { typeNames: ["ex:roads"] });
const xml = await (await fetch(url)).text();
const { featureTypes } = parseFeatureTypes(xml, domParserAdapter);

for (const field of featureTypes[0]?.fields ?? []) {
  if (field.type === "geometry") {
    console.log(field.name, field.geometryType); // "geom" "LineString"
  } else if (field.type === "string") {
    console.log(field.name, field.values, field.maxLength); // "surface" ["asphalt", "gravel"] undefined
  }
}
```

Any adapter of `@xmlez` works. An exception of the server is thrown as a `ServerExceptionError` of [`@wfs-ts/parser`](../parser).

| `type` of a field                                                       | What it is                                                             |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `string`, `integer`, `number`, `boolean`, `date`, `dateTime` and `time` | A value, which [`@wfs-ts/filter`](../filter) can compare               |
| `geometry`                                                              | A geometry, with its `geometryType` as GeoJSON calls it, unless any    |
| `complex`                                                               | Something with elements in it. What these are is not told              |
| `unknown`                                                               | The schema does not say, or its type is in a document that is not here |

Each field also has `required`, `many`, `nillable`, its `typeName` in the schema, and a `description` when there is one.

- **The properties that GML gives to every feature are left out,** such as `gml:name` and `gml:description`. A feature can have them. GeoServer uses these for columns called `name` and `description`, which are then not in the schema.
- **`geometryType` is what the server announces.** Features can have a `MultiPolygon` where it says `Polygon`.
- **The integers of a server can be larger than those of JavaScript:** `xsd:long` and `xsd:integer` are both `integer`. `typeName` tells which.

## Schemas in more than one document

A schema can refer to others. That of GeoServer has nothing else when you ask for types of more than one namespace. This package does not fetch, so it gives the `references`. Get them until there are no new ones, and parse all documents together:

```ts
async function allDocuments(url: string): Promise<readonly string[]> {
  const documents = new Map<string, string>();
  const queue = [url];
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    if (!documents.has(next)) {
      const xml = await (await fetch(next)).text();
      documents.set(next, xml);
      const { references } = parseFeatureTypes(xml, domParserAdapter);
      queue.push(...references.map(({ location }) => new URL(location, next).href));
    }
  }
  return [...documents.values()];
}

const { featureTypes, missing } = parseFeatureTypes(await allDocuments(url), domParserAdapter);
```

`missing` has the names that no document has. The schemas of GML and of the W3C are not needed, and are not in `references`. The locations come from the server: check them when your code runs where it can reach more than its user can.
