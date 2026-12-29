/**
 * Every library behind the same functions. One that a library does not have is left out, `missing()`
 * says that it lacks a part of one, and `undefined` stands for a value that it does not give.
 * `byHand()` says that the caller has to do or know something that the library leaves to them. Each is
 * used as somebody who knows it would. The documents are in `documents.mjs`, and `cases.mjs` has the
 * forms of what is passed and given back.
 *
 * - `capabilities(xml)`: what the document has, in one form.
 * - `names(xml)`: only the names of the types, for the speed.
 * - `rewrite(xml)`: capabilities that are read and written again.
 * - `fields(xml)`: the properties of each type in a schema.
 * - `getFeatureUrl(options)`, `describeUrl(names)`, `propertyValueUrl(options)`,
 *   `storedQueryUrl(options)`: URLs. `capabilities`, `url` and `namespaces`,
 *   those of the server, are in the options for the libraries that need them.
 * - `filter(spec)`: XML that has the filter in it.
 * - `getFeatureXml(options)`, `lockXml(options)`: requests to send.
 * - `resultInfo(xml)`, `nextStart(page, xml)`, `features(xml)`: about an answer. The features are GeoJSON.
 * - `values(xml)`: those in the answer of GetPropertyValue.
 * - `storedQueries(xml)`, `storedQueryParameters(xml)`: names.
 * - `transaction(actions)`: XML. `transactionResult(xml)`: `{ ids, updated }`.
 * - `exception(xml)`: the code and text of an exception.
 */
import { loadOurs } from "./tools/wfs-ts.mjs";
import { loadOgcClient } from "./tools/ogc-client.mjs";
import { loadStefanaki } from "./tools/stefanaki.mjs";
import { loadOpenLayers } from "./tools/ol.mjs";
import { loadHonua } from "./tools/honua.mjs";
import { loadLoaders } from "./tools/loaders-gl.mjs";
import { loadGeoXml } from "./tools/geo-xml.mjs";
import { loadJsonix } from "./tools/jsonix.mjs";

/** Only the wanted library is loaded, since the speed is measured one at a time. */
export const LOADERS = {
  "wfs-ts": loadOurs,
  "ogc-client": loadOgcClient,
  stefanaki: loadStefanaki,
  ol: loadOpenLayers,
  honua: loadHonua,
  "loaders.gl": loadLoaders,
  "geo-xml": loadGeoXml,
  jsonix: loadJsonix,
};
