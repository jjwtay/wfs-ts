<script setup lang="ts">
import { COMPARISONS, LOGIC, PLACES, TIMES } from "./filter-samples.ts";
import FilterSamples from "./FilterSamples.vue";
</script>

# Filters

The functions of [`@wfs-ts/filter`](/packages/filter) make filters. Below each one is the XML that
`filterXml` writes for it, made by the package itself.

## Values

<FilterSamples :samples="COMPARISONS" />

## Logic

<FilterSamples :samples="LOGIC" />

## Places

Here `point` is `{ type: "Point", coordinates: [4.9, 52.4] }`. Coordinates have the longitude
first, as in GeoJSON. They are written in the order that the system of coordinates has.

<FilterSamples :samples="PLACES" />

A geometry is best taken from GeoJSON of your map. For a distance, first try how a server
understands the unit: [not all do](/guide/servers#filters).

## Times

<FilterSamples :samples="TIMES" />

The first form works at more servers.

## Send it

```ts
import { atLeast, filterXml, getFeatureXml } from "@wfs-ts/filter";
import { getFeatureUrl } from "@wfs-ts/request";

const filter = atLeast("ex:lanes", 2);

// In a URL, when it is short:
getFeatureUrl(server, { typeName: "ex:roads", filter: filterXml(filter, saxAdapter) });

// As XML to send with POST, of any length:
const body = getFeatureXml({ typeName: "ex:roads", filter }, saxAdapter);
await fetch(postUrl, { method: "POST", headers: { "content-type": "text/xml" }, body });
```
