import { GET_URL } from "./shared.mjs";

const cornersOf = (box) => box && box.flat();

const answering = (xml, sent = []) => ({
  core: {
    fetch: async (url) => {
      sent.push(String(url));
      return new Response(xml, { headers: { "content-type": "text/xml" } });
    },
  },
});

const namesOf = (list) => list && [list].flat().map(({ name }) => name);

export async function loadLoaders() {
  const { WFSLoader } = await import("@loaders.gl/ogc/wms");
  const { _WFSCapabilitiesLoader: Capabilities } = await import("@loaders.gl/ogc/wfs/bundled");
  const { createDataSource } = await import("@loaders.gl/core");
  const sourceOf = (xml, wfs = {}, url = GET_URL, sent = []) =>
    createDataSource(url, [WFSLoader], { ...answering(xml, sent), wfs });

  return {
    async capabilities(xml) {
      const document = await (await sourceOf(xml)).getCapabilities();
      const { serviceIdentification, serviceProvider, operationsMetadata, featureTypes } = document;
      const http = operationsMetadata?.GetFeature?.dCP?.hTTP;
      const own = document.filter_Capabilities;
      return {
        types: featureTypes?.map((type) => ({
          name: type.name,
          title: type.title,
          abstract: type.abstract,
          defaultCrs: type.crs[0],
          otherCrs: type.crs.slice(1),
          box: cornersOf(type.boundingBox),
        })),
        title: serviceIdentification?.title,
        provider: serviceProvider?.providerName,
        getUrl: http?.get?.href,
        postUrl: http?.post?.href,
        formats: [operationsMetadata?.GetFeature?.parameter]
          .flat()
          .find((one) => one?.name === "outputFormat")?.allowedValues?.value,
        countDefault: [document.operationsMetadata?.constraint].flat()[0]?.defaultValue,
        spatial: namesOf(own?.spatial_Capabilities?.spatialOperators?.spatialOperator),
        temporal: namesOf(own?.temporal_Capabilities?.temporalOperators?.temporalOperator),
      };
    },
    names: (xml) => Capabilities.parseTextSync(xml).featureTypes.map(({ name }) => name),
    async getFeatureUrl({
      typeName,
      bbox,
      srsName,
      sortBy,
      hits,
      filter,
      params,
      url,
      ...options
    }) {
      if (filter) {
        return "by hand";
      }
      return (await sourceOf("", {}, url)).getFeaturesURL(
        {
          typeName,
          srsName,
          ...(bbox && { bbox: srsName ? [...bbox, srsName] : bbox }),
          ...(hits && { resultType: "hits" }),
          ...(sortBy && {
            sortBy: sortBy.map((one) => `${one.property}${one.descending ? " DESC" : ""}`),
          }),
          ...(options.count !== undefined && { count: options.count }),
          ...(options.startIndex !== undefined && { startIndex: options.startIndex }),
          ...(options.propertyNames && { propertyName: options.propertyNames }),
        },
        params,
      );
    },
    async resultInfo(xml) {
      const table = await featuresOf(xml);
      return { matched: table.numberMatched };
    },
    /** It goes by the counts, with a second request that is remembered here. */
    async nextStart({ startIndex, count }, xml) {
      const sent = [];
      const source = await sourceOf(xml, { wfsParameters: { startIndex } }, GET_URL, sent);
      const pages = source.getFeaturesInPages(
        {
          layers: "ex:roads",
          boundingBox: [
            [0, 0],
            [1, 1],
          ],
          format: "geojson",
        },
        { pageSize: count },
      );
      const iterator = pages[Symbol.asyncIterator]();
      await iterator.next();
      await iterator.next().catch(() => undefined);
      return sent[1] ? Number(new URL(sent[1]).searchParams.get("STARTINDEX")) : "none";
    },
    /** As GML, which it can read too. By itself it asks for JSON. */
    features: async (xml) => (await featuresOf(xml)).features,
    async exception(xml) {
      try {
        await (await sourceOf(xml)).getCapabilities();
      } catch (error) {
        return error.message;
      }
      return "";
    },
  };

  async function featuresOf(xml) {
    return (await sourceOf(xml)).getFeatures({
      layers: "ex:roads",
      boundingBox: [
        [0, 0],
        [1, 1],
      ],
      format: "geojson",
    });
  }
}
