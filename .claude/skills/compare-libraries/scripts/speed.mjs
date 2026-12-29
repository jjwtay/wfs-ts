/** Times one library on capabilities of 1000 feature types, and prints a line of JSON. */
import { performance } from "node:perf_hooks";
import process from "node:process";

import { capabilities } from "./documents.mjs";
import { LOADERS } from "./tools.mjs";

const TYPES = 1000;
const MAX_RUNS = 9;
const MAX_TIME = 500;

const type = (index) =>
  `<FeatureType><Name>ex:type${index}</Name><Title>Type ${index}</Title><Abstract>What type ${index} has, and where it comes from.</Abstract><ows:Keywords><ows:Keyword>road</ows:Keyword><ows:Keyword>type ${index}</ows:Keyword></ows:Keywords><DefaultCRS>urn:ogc:def:crs:EPSG::28992</DefaultCRS>${[4326, 3857, 25832, 3035].map((code) => `<OtherCRS>urn:ogc:def:crs:EPSG::${code}</OtherCRS>`).join("")}<OutputFormats><Format>application/gml+xml; version=3.2</Format><Format>application/json</Format></OutputFormats><ows:WGS84BoundingBox><ows:LowerCorner>5 47</ows:LowerCorner><ows:UpperCorner>15 55</ows:UpperCorner></ows:WGS84BoundingBox><MetadataURL xlink:href="https://example.com/metadata?id=${index}"/></FeatureType>`;
const xml = capabilities(Array.from({ length: TYPES }, (_, index) => type(index)).join(""));

const tool = process.argv[2];
const { log } = console;
Object.assign(console, { log() {}, warn() {} });
const { names } = await LOADERS[tool]();
try {
  await names(xml);
} catch (error) {
  // A library that refuses the document, which is not a fault of the comparison.
  log(JSON.stringify({ error: String(error.message).slice(0, 200) }));
  process.exit(0);
}
const times = [];
let found;
const begin = performance.now();
while (times.length < 3 || (times.length < MAX_RUNS && performance.now() - begin < MAX_TIME)) {
  const start = performance.now();
  const all = await names(xml);
  times.push(performance.now() - start);
  found = all.filter(Boolean).length;
}
times.sort((a, b) => a - b);
log(
  JSON.stringify({
    megabytes: Number((xml.length / 1e6).toFixed(1)),
    isComplete: found === TYPES,
    runs: times.length,
    medianMs: Math.round(times[Math.floor(times.length / 2)]),
    bestMs: Math.round(times[0]),
  }),
);
process.exit(0);
