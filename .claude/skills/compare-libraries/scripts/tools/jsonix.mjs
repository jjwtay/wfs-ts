import { createRequire } from "node:module";

import { missing } from "./shared.mjs";

const require = createRequire(import.meta.url);

/** The special characters of its names are in the way: `{namespace}local` with a prefix. */
const nameOf = ({ prefix, localPart }) => (prefix ? `${prefix}:${localPart}` : localPart);

const typesOf = (document) => document.featureTypeList?.featureType ?? [];

export async function loadJsonix() {
  const { Jsonix } = require("jsonix");
  const schemas = require("ogc-schemas");
  const { XLink_1_0: XLink, XSD_1_0: XSD } = require("w3c-schemas");
  const needed = [
    "WFS_2_0",
    "Filter_2_0",
    "OWS_1_1_0",
    "GML_3_2_1",
    "SMIL_2_0",
    "SMIL_2_0_Language",
  ];
  const more = ["ISO19139_GMD_20070417", "ISO19139_GCO_20070417", "ISO19139_GSS_20070417"];
  const rest = ["ISO19139_GTS_20070417", "ISO19139_GSR_20070417", "ISO19139_2_GMI_1_0"];
  const mappings = [...needed, ...more, ...rest].map((name) => schemas[name]).filter(Boolean);
  const context = new Jsonix.Context([XLink, ...(XSD ? [XSD] : []), ...mappings], {
    namespacePrefixes: {
      "http://www.opengis.net/wfs/2.0": "wfs",
      "http://www.opengis.net/fes/2.0": "fes",
      "http://www.opengis.net/ows/1.1": "ows",
      "http://www.w3.org/1999/xlink": "xlink",
    },
  });
  /** The versions of WFS have the same names, so each has a context of its own. */
  const older = (names) =>
    new Jsonix.Context([XLink, ...names.map((name) => schemas[name]).filter(Boolean)]);
  const version11 = older([
    "WFS_1_1_0",
    "Filter_1_1_0",
    "OWS_1_0_0",
    "GML_3_1_1",
    "SMIL_2_0",
    "SMIL_2_0_Language",
  ]);
  const contextOf = (xml) => {
    const [root] = /<\w[^>]*>/.exec(xml);
    if (/opengis\.net\/(?:wfs\/2\.0|ows\/1\.1)"/.test(root)) {
      return context;
    }
    return /opengis\.net\/ows"/.test(root)
      ? version11
      : missing("its mappings of WFS 1.0.0 have no capabilities and exceptions");
  };
  const read = (xml) => contextOf(xml).createUnmarshaller().unmarshalString(xml);
  /** It reads any document that it has a mapping for, and says which one it is. */
  const readAs = (xml, name) => {
    const document = read(xml);
    return document.name.localPart === name ? document.value : missing(`not ${name}`);
  };

  return {
    capabilities(xml) {
      const document = readAs(xml, "WFS_Capabilities");
      const { operationsMetadata, serviceIdentification, serviceProvider } = document;
      const getFeature = operationsMetadata?.operation.find(({ name }) => name === "GetFeature");
      const urlOf = (method) =>
        getFeature?.dcp
          .flatMap(({ http }) => http.getOrPost)
          .find(({ name }) => name.localPart === method)?.value.href;
      const own = document.filterCapabilities;
      return {
        types: typesOf(document).map((type) => {
          const [box] = type.wgs84BoundingBox ?? [];
          return {
            name: nameOf(type.name),
            title: type.title?.[0]?.value,
            abstract: type["_abstract"]?.[0]?.value,
            keywords: type.keywords?.flatMap(({ keyword }) => keyword.map(({ value }) => value)),
            defaultCrs: type.defaultCRS,
            otherCrs: type.otherCRS,
            box: box && [...box.lowerCorner, ...box.upperCorner],
          };
        }),
        title: serviceIdentification?.title?.[0]?.value,
        provider: serviceProvider?.providerName,
        getUrl: urlOf("Get"),
        postUrl: urlOf("Post"),
        formats: getFeature?.parameter
          ?.find(({ name }) => name === "outputFormat")
          ?.allowedValues.valueOrRange.map(({ value }) => value),
        countDefault: operationsMetadata?.constraint?.find(({ name }) => name === "CountDefault")
          ?.defaultValue?.value,
        spatial: own?.spatialCapabilities?.spatialOperators.spatialOperator.map(({ name }) => name),
        temporal: own?.temporalCapabilities?.temporalOperators.temporalOperator.map(
          ({ name }) => name,
        ),
      };
    },
    names: (xml) => typesOf(read(xml).value).map(({ name }) => nameOf(name)),
    rewrite: (xml) => context.createMarshaller().marshalString(read(xml)),
    storedQueries: (xml) => read(xml).value.storedQuery.map(({ id }) => id),
    storedQueryParameters: (xml) =>
      read(xml).value.storedQueryDescription[0].parameter.map(({ name }) => name),
    transactionResult(xml) {
      const { insertResults, transactionSummary } = readAs(xml, "TransactionResponse");
      return {
        ids: insertResults.feature.flatMap(({ resourceId }) => resourceId.map(({ rid }) => rid)),
        updated: Number(transactionSummary.totalUpdated),
      };
    },
    exception: (xml) => JSON.stringify(read(xml).value),
  };
}
