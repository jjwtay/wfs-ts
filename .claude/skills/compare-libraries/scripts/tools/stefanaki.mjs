import {
  byHand,
  escapePattern,
  GET_URL,
  isNorthFirst,
  missing,
  NAMESPACE,
  withParameters,
} from "./shared.mjs";

const COMPARISONS = {
  equalTo: "eq",
  notEqualTo: "neq",
  lessThan: "lt",
  atMost: "lte",
  greaterThan: "gt",
  atLeast: "gte",
};
const RELATIONS = [
  "Intersects",
  "Within",
  "Contains",
  "Disjoint",
  "Touches",
  "Overlaps",
  "Crosses",
];

function filterOf(spec) {
  const { op, property, srsName } = spec;
  if (srsName && isNorthFirst(srsName)) {
    return byHand("coordinates are written as they are given");
  }
  if (op in COMPARISONS) {
    if (spec.other || spec.call) {
      return missing("only a property and a value");
    }
    return { op: COMPARISONS[op], property, value: spec.value, matchCase: spec.matchCase };
  }
  switch (op) {
    case "and":
    case "or":
      return { op, filters: spec.filters.map(filterOf) };
    case "not":
      return { op, filters: [filterOf(spec.filter)] };
    case "between":
      return { op, property, lower: spec.lower, upper: spec.upper };
    case "isNull":
      return { op, property };
    case "like":
      return { op, property, value: spec.pattern, singleChar: "?" };
    case "containsText":
      return byHand(escapePattern(spec.text));
    case "ids":
      return { op: "id", ids: spec.ids };
    case "box": {
      const [west, south, east, north] = spec.box;
      const corners = {
        type: "LineString",
        coordinates: [
          [west, south],
          [east, north],
        ],
      };
      return { op: "bbox", property, geometry: corners, srsName };
    }
    case "spatial":
      return RELATIONS.includes(spec.relation)
        ? { op: spec.relation.toLowerCase(), property, geometry: spec.geometry, srsName }
        : missing(spec.relation);
    default:
      return missing(op);
  }
}

const urlOf = ({ url, params }) => withParameters(url, params);

const optionsOf = ({ typeName, sortBy, filter, bbox, hits, params, ...options }) => {
  if (sortBy) {
    return byHand("a parameter that is added");
  }
  if (bbox && isNorthFirst(options.srsName)) {
    return byHand("the box is written as it is given");
  }
  return {
    ...options,
    typeNames: [typeName],
    ...(bbox && { bbox }),
    ...(filter && { filter: filterOf(filter) }),
    ...(hits && { resultType: "hits" }),
    ...(params && { raw: { kvp: params } }),
  };
};

const actionOf = ({ kind, feature, properties, filter, areas }) => {
  if (areas || Object.keys(feature?.properties ?? {}).length > 1) {
    return byHand("it does not know the schema");
  }
  if (feature?.geometry || properties?.geom) {
    return properties ? missing("a geometry in an update") : byHand("the order of the axes");
  }
  return {
    kind,
    typeName: "ex:roads",
    ...(filter && { filter: filterOf(filter) }),
    ...(kind === "insert" && { features: [feature] }),
    ...(kind === "replace" && { feature }),
    ...(properties && {
      properties: Object.entries(properties).map(([name, value]) => ({
        name: `ex:${name}`,
        ...(value !== null && { value }),
      })),
    }),
  };
};

export async function loadStefanaki() {
  const { WfsClient, isOwsExceptionError } = await import("@stefanaki/wfs-ts");
  /** A client whose requests get `answer`, and are remembered. */
  function clientOf(answer, options) {
    const sent = [];
    const client = new WfsClient({
      baseUrl: GET_URL,
      versionStrategy: "2.0.0",
      namespaces: { ex: NAMESPACE },
      axios: {
        async request(config) {
          sent.push(config);
          return { status: 200, headers: { "content-type": "text/xml" }, data: answer };
        },
      },
      ...options,
    });
    return { client, sent };
  }
  const EMPTY = '<FeatureCollection xmlns="http://www.opengis.net/wfs/2.0"/>';
  const sentBy = async (run, options) => {
    const { client, sent } = clientOf(EMPTY, options);
    await run(client);
    return sent.at(-1);
  };
  const capabilitiesOf = (xml) => clientOf(xml).client.getCapabilities();

  return {
    async capabilities(xml) {
      const { serviceIdentification, operations } = await capabilitiesOf(xml);
      // The rest is `raw`: what its XML parser gives, with the prefixes of the document.
      return {
        title: serviceIdentification?.title,
        getUrl: operations.GetFeature?.get,
        postUrl: operations.GetFeature?.post,
      };
    },
    getFeatureUrl: async (options) =>
      urlOf(await sentBy((client) => client.getFeature(optionsOf(options)))),
    async getFeatureXml({ namespaces = { ex: NAMESPACE }, ...options }) {
      const wanted = { ...optionsOf(options), requestStyle: "POST" };
      return (await sentBy((client) => client.getFeature(wanted), { namespaces })).data;
    },
    lockXml: async ({ typeName, filter, expiry }) =>
      (
        await sentBy((client) =>
          client.lockFeature({ typeNames: [typeName], filter: filterOf(filter), expiry }),
        )
      ).data,
    describeUrl: async (typeNames) =>
      urlOf(await sentBy((client) => client.describeFeatureType({ typeNames }))),
    propertyValueUrl: async ({ typeName, property }) =>
      urlOf(
        await sentBy((client) =>
          client.getPropertyValue({ typeNames: [typeName], valueReference: property }),
        ),
      ),
    /** With what it sends, since that has the namespaces, which its function for filters leaves out. */
    filter: async (spec) => {
      const filter = filterOf(spec);
      return (
        await sentBy((client) =>
          client.getFeature({ typeNames: ["ex:roads"], filter, requestStyle: "POST" }),
        )
      ).data;
    },
    async features(xml) {
      const { client } = clientOf(xml, { axisOrderStrategy: "forceLonLat" });
      return (await client.getFeature({ typeNames: ["ex:roads"] })).features;
    },
    values: (xml) =>
      clientOf(xml).client.getPropertyValue({
        typeNames: ["ex:roads"],
        valueReference: "ex:name",
      }),
    storedQueries: async (xml) =>
      (await clientOf(xml).client.listStoredQueries()).map(({ id }) => id),
    storedQueryParameters: async (xml) =>
      (await clientOf(xml).client.describeStoredQueries())[0].parameters.map(({ name }) => name),
    transaction: async (actions) =>
      (await sentBy((client) => client.transaction({ actions: actions.map(actionOf) }))).data,
    async transactionResult(xml) {
      const { insertResults, totalUpdated } = await clientOf(xml).client.transaction({
        actions: [],
      });
      return {
        ids: insertResults.flatMap(({ resourceIds }) => resourceIds),
        updated: totalUpdated,
      };
    },
    async exception(xml) {
      try {
        await capabilitiesOf(xml);
      } catch (error) {
        return isOwsExceptionError(error)
          ? error.exceptions.map(({ exceptionCode, text }) => `${exceptionCode} ${text}`).join("\n")
          : error.message;
      }
      return "";
    },
  };
}
