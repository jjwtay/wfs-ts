import { HITS, SCHEMA, TWO_SCHEMAS, WHOLE } from "../documents.mjs";
import { byHand, isNorthFirst, missing } from "./shared.mjs";

/** The names of its types of properties, in the words of the cases. */
const TYPES = { float: "number" };
const GEOMETRIES = {
  point: "Point",
  linestring: "LineString",
  polygon: "Polygon",
  multipoint: "MultiPoint",
  multilinestring: "MultiLineString",
  multipolygon: "MultiPolygon",
};

export async function loadOgcClient() {
  const { enableFallbackWithoutWorker, WfsEndpoint } = await import("@camptocamp/ogc-client");
  enableFallbackWithoutWorker();
  let count = 0;
  /** It remembers what it fetched, so each document gets a server of its own. */
  async function endpointOf(capabilities, answers = {}) {
    count += 1;
    const host = `https://server${count}.example.com/wfs`;
    globalThis.fetch = async (url) => {
      const request = new URL(url).searchParams.get("REQUEST");
      return new Response(answers[request] ?? capabilities, {
        status: 200,
        headers: { "content-type": "text/xml" },
      });
    };
    return new WfsEndpoint(host).isReady();
  }

  return {
    async capabilities(xml) {
      const endpoint = await endpointOf(xml);
      const { title, provider } = endpoint.getServiceInfo();
      return {
        types: endpoint.getFeatureTypes().map(({ name }) => {
          const { boundingBox, ...type } = endpoint.getFeatureTypeSummary(name);
          return { ...type, box: boundingBox };
        }),
        title,
        provider: provider?.name,
        getUrl: endpoint.getOperationUrl("GetFeature"),
        postUrl: endpoint.getOperationUrl("GetFeature", "Post"),
        // It gives those of the service with each type.
        formats: endpoint.getFeatureTypeSummary(endpoint.getFeatureTypes()[0]?.name)?.outputFormats,
      };
    },
    names: async (xml) => (await endpointOf(xml)).getFeatureTypes().map(({ name }) => name),
    async fields(xml) {
      const answers = { DescribeFeatureType: xml, GetFeature: HITS };
      if (xml === TWO_SCHEMAS) {
        return missing("it asks for one type at a time");
      }
      const result = {};
      for (const name of ["roads", "trees"]) {
        const endpoint = await endpointOf(WHOLE, answers);
        const type = await endpoint.getFeatureTypeFull(`ex:${name}`);
        result[name] = [
          ...Object.entries(type.properties).map(([own, kind]) => ({
            name: own,
            type: TYPES[kind] ?? kind,
          })),
          ...(type.geometryName
            ? [
                {
                  name: type.geometryName,
                  type: "geometry",
                  geometryType: GEOMETRIES[type.geometryType],
                },
              ]
            : []),
        ];
      }
      return result;
    },
    async getFeatureUrl({ capabilities = WHOLE, ...options }) {
      const { typeName, bbox, srsName, sortBy, filter, params } = options;
      if (filter || params) {
        return byHand("the URL that it gives can be added to");
      }
      if (bbox && isNorthFirst(srsName)) {
        return byHand("the box is written as it is given");
      }
      const endpoint = await endpointOf(capabilities);
      return endpoint.getFeatureUrl(typeName, {
        maxFeatures: options.count,
        startIndex: options.startIndex,
        attributes: options.propertyNames,
        hitsOnly: options.hits,
        outputCrs: srsName,
        extent: bbox,
        extentCrs: bbox && srsName,
        sortBy: sortBy?.map(({ property, descending }) => [descending ? "D" : "A", property]),
      });
    },
    /** It reads the number of features of a type, with its properties. */
    async resultInfo(xml) {
      const endpoint = await endpointOf(WHOLE, { DescribeFeatureType: SCHEMA, GetFeature: xml });
      return { matched: (await endpoint.getFeatureTypeFull("ex:roads")).objectCount };
    },
    async exception(xml) {
      try {
        await endpointOf(xml);
      } catch (error) {
        return `${error.code} ${error.message}`;
      }
      return "";
    },
  };
}
