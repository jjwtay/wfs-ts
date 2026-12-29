import { SCHEMA, WHOLE } from "../documents.mjs";
import { byHand, codeOf, escapePattern, GET_URL, missing, NAMESPACE } from "./shared.mjs";

const COMPARISONS = {
  equalTo: "eq",
  notEqualTo: "ne",
  lessThan: "lt",
  atMost: "lte",
  greaterThan: "gt",
  atLeast: "gte",
};
const RELATIONS = ["Intersects", "Within", "Contains", "Touches", "Overlaps", "Crosses"];

/** Esri tells the outside of a polygon from its holes by their direction. */
const areaOf = (ring) =>
  ring
    .slice(1)
    .reduce((sum, [x, y], index) => sum + (x - ring[index][0]) * (y + ring[index][1]), 0);
const ringsOf = (rings) =>
  rings.map((ring, index) => (areaOf(ring) > 0 === (index === 0) ? ring : ring.toReversed()));

/** Its geometries are those of Esri. */
function esriOf(geometry, srsName) {
  const spatialReference = { wkid: codeOf(srsName) };
  switch (geometry.type) {
    case "Point": {
      const [x, y] = geometry.coordinates;
      return { geometryType: "esriGeometryPoint", geometry: { x, y, spatialReference } };
    }
    case "Polygon":
      return {
        geometryType: "esriGeometryPolygon",
        geometry: { rings: ringsOf(geometry.coordinates), spatialReference },
      };
    default:
      return {
        geometryType: "esriGeometryPolygon",
        geometry: { rings: geometry.coordinates.flatMap(ringsOf), spatialReference },
      };
  }
}
const envelopeOf = ([xmin, ymin, xmax, ymax], srsName) => ({
  geometryType: "esriGeometryEnvelope",
  geometry: { xmin, ymin, xmax, ymax, spatialReference: { wkid: codeOf(srsName) } },
});

/** It only asks for a system that the type has. */
const withSystem = (xml, crs) =>
  crs && codeOf(crs) === 3035 ? xml.replaceAll("EPSG::3857", "EPSG::3035") : xml;

export async function loadHonua() {
  const { HonuaClient, wfs, wfsSource } = await import("@honua/sdk-js/honua");
  const { queryFilter: typed } = await import("@honua/sdk-js/contract");
  const EMPTY = '{"type":"FeatureCollection","features":[],"numberMatched":100,"numberReturned":0}';

  /** Its client, with a server that gives `answers` for the names of the requests. */
  function clientOf(answers, sent = [], url = GET_URL) {
    return new HonuaClient({
      // It only asks this server.
      baseUrl: new URL(url).origin,
      retry: false,
      fetchFn: async (address, { body } = {}) => {
        const request =
          new URL(address).searchParams.get("request") ?? /<wfs:(\w+)/.exec(body)?.[1] ?? "";
        sent.push({ url: String(address), body, request });
        const answer = answers[request] ?? EMPTY;
        const type = answer.startsWith("{") ? "application/json" : "text/xml";
        return new Response(answer, { headers: { "content-type": type } });
      },
    });
  }
  const handleOf = (answers, sent, url = GET_URL) => wfs(clientOf(answers, sent, url), url);

  function filterOf(spec) {
    const { op } = spec;
    // It refuses names with a prefix.
    const property = spec.property?.replace(/^.*:/, "");
    if (op in COMPARISONS) {
      return spec.other || spec.call || spec.matchCase === false
        ? missing("only a property and a value")
        : typed[COMPARISONS[op]](property, spec.value);
    }
    switch (op) {
      case "and":
      case "or":
        return typed[op](...spec.filters.map(filterOf));
      case "not":
        return typed.not(filterOf(spec.filter));
      case "between":
        return typed.between(property, spec.lower, spec.upper);
      case "isNull":
        return typed.isNull(property);
      case "like":
        // Its patterns are those of SQL.
        return typed.like(property, spec.pattern.replaceAll("*", "%"));
      case "containsText":
        return byHand(escapePattern(spec.text));
      case "during":
        return typed.during(property, spec.start, spec.end);
      case "after":
        return typed.after(property, spec.time);
      default:
        return missing(op);
    }
  }
  /** Geometries go in a member of their own, which is the one that has a system of coordinates. */
  function queryOf(filter) {
    if (filter.op === "box") {
      return { spatialFilter: envelopeOf(filter.box, filter.srsName) };
    }
    if (filter.op === "spatial") {
      return RELATIONS.includes(filter.relation)
        ? {
            spatialFilter: {
              ...esriOf(filter.geometry, filter.srsName),
              spatialRel: `esriSpatialRel${filter.relation}`,
            },
          }
        : missing(filter.relation);
    }
    return { filter: filterOf(filter) };
  }

  const sourceOf = (answers, sent, more = {}) =>
    wfsSource(
      {
        id: "roads",
        protocol: "wfs",
        capabilities: new Set(["query", "queryAll", "applyEdits", "stream"]),
        locator: {
          url: GET_URL.split("?")[0],
          typeName: "ex:roads",
          geometryName: "geom",
          featureNamespace: NAMESPACE,
          ...more,
        },
      },
      clientOf(answers, sent, more.url),
      "strict",
    );
  const CAPABILITIES = { GetCapabilities: WHOLE, DescribeFeatureType: SCHEMA };
  async function sentFor(query, locator, answers = CAPABILITIES) {
    const sent = [];
    await sourceOf(answers, sent, locator).query(query);
    return sent.find(({ request }) => request === "GetFeature");
  }

  async function transaction([{ kind, feature, properties, filter, areas }]) {
    if (kind === "replace" || (filter && filter.op !== "ids")) {
      return missing("only changes by an identifier");
    }
    if (areas || Object.keys(feature?.properties ?? {}).length > 1) {
      return byHand("it does not use the schema");
    }
    const { geom, ...own } = feature?.properties ?? properties ?? {};
    const attributes = Object.fromEntries(
      Object.entries(own).map(([name, value]) => [`ex:${name}`, value]),
    );
    const [id] = filter?.ids ?? [];
    const one = { id, attributes, geometry: feature?.geometry ?? geom };
    const sent = [];
    const answers = {
      ...CAPABILITIES,
      Transaction: (await import("../documents.mjs")).TRANSACTION_RESPONSE,
    };
    const result = await sourceOf(answers, sent, {
      srsName: "urn:ogc:def:crs:EPSG::4326",
      geometryName: "ex:geom",
    }).applyEdits({
      ...(kind === "insert" && { adds: [one] }),
      ...(kind === "update" && { updates: [one] }),
      ...(kind === "delete" && { deletes: [id] }),
    });
    const body = sent.find(({ request }) => request === "Transaction")?.body;
    if (body === undefined) {
      throw new Error(`not sent: ${JSON.stringify(result)}`);
    }
    return body;
  }
  const read = (xml) => handleOf({ GetCapabilities: xml }).capabilities();

  return {
    async capabilities(xml) {
      const { operations, featureTypes, filterCapabilities } = await read(xml);
      const getFeature = operations.get("GetFeature");
      return {
        types: featureTypes.map(({ wgs84BoundingBox: box, ...type }) => ({
          ...type,
          box: box && [box.xmin, box.ymin, box.xmax, box.ymax],
        })),
        getUrl: getFeature?.getUrl,
        postUrl: getFeature?.postUrl,
        formats: getFeature?.outputFormats,
        spatial: filterCapabilities.spatial,
        temporal: filterCapabilities.temporal,
      };
    },
    names: async (xml) => (await read(xml)).featureTypes.map(({ name }) => name),
    async getFeatureUrl({ typeName, bbox, srsName, sortBy, filter, hits, params, ...options }) {
      const { capabilities = WHOLE, url, namespaces = { ex: NAMESPACE } } = options;
      const featureNamespace = namespaces[typeName.split(":")[0]];
      if (params) {
        return byHand("the URL that it gives can be added to");
      }
      if (hits) {
        const sent = [];
        const handle = handleOf({ GetCapabilities: capabilities }, sent);
        await handle.capabilities();
        // Its handle for one type has more than its query.
        await handle.featureType(typeName).getFeature({ resultType: "hits" });
        return sent.at(-1).url;
      }
      const sent = await sentFor(
        {
          ...(filter && queryOf(filter)),
          ...(bbox && { spatialFilter: envelopeOf(bbox, srsName) }),
          ...(srsName && { crs: srsName }),
          ...(options.propertyNames && { fields: options.propertyNames }),
          ...(sortBy && {
            orderBy: sortBy.map(({ property, descending }) => ({
              field: property,
              direction: descending ? "desc" : "asc",
            })),
          }),
          ...(options.count !== undefined && {
            pagination: { limit: options.count, offset: options.startIndex },
          }),
        },
        { typeName, featureNamespace, ...(url && { url }) },
        { ...CAPABILITIES, GetCapabilities: withSystem(capabilities, srsName) },
      );
      return sent.url;
    },
    async filter(spec) {
      const { url, body } = await sentFor(queryOf(spec), undefined, {
        ...CAPABILITIES,
        GetCapabilities: withSystem(WHOLE, spec.srsName),
      });
      return new URL(url).searchParams.get("filter") ?? body;
    },
    async storedQueryUrl({ id, parameters }) {
      const sent = [];
      await handleOf({}, sent).storedQuery(id).execute({ parameters });
      return sent.at(-1).url;
    },
    async describeUrl([name]) {
      const sent = [];
      await handleOf({ DescribeFeatureType: SCHEMA }, sent).describeFeatureType(name);
      return sent.at(-1).url;
    },
    async propertyValueUrl({ typeName, property }) {
      const sent = [];
      await handleOf({}, sent).featureType(typeName).getPropertyValue({ valueReference: property });
      return sent.at(-1).url;
    },
    storedQueries: (xml) => handleOf({ ListStoredQueries: xml }).storedQueries(),
    transaction,
    async transactionResult(xml) {
      const summary = await handleOf({ Transaction: xml })
        .featureType("ex:roads")
        .transaction({ body: "<wfs:Transaction/>" });
      return {
        ids: summary.insertResults.flatMap(({ ids }) => ids),
        updated: summary.totalUpdated,
      };
    },
    async exception(xml) {
      try {
        await read(xml);
      } catch (error) {
        return `${error.exceptionCode} ${error.message}`;
      }
      return "";
    },
  };
}
