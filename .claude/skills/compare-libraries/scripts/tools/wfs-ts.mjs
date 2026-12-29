import { WHOLE } from "../documents.mjs";
import { GET_URL, missing, NAMESPACE } from "./shared.mjs";

export async function loadOurs() {
  const { saxAdapter } = await import("@xmlez/adapter-sax");
  const parser = await import("@wfs-ts/parser");
  const request = await import("@wfs-ts/request");
  const filters = await import("@wfs-ts/filter");
  const { parseFeatureTypes } = await import("@wfs-ts/schema");
  const changes = await import("@wfs-ts/transaction");
  const { SCHEMA } = await import("../documents.mjs");
  const read = (xml) => parser.parseCapabilities(xml, saxAdapter);

  const operandOf = ({ property, call }) =>
    call ? filters.call(call[0], filters.property(call[1])) : property;
  const COMPARISONS = ["equalTo", "notEqualTo", "lessThan", "atMost", "greaterThan", "atLeast"];
  function predicateOf(spec) {
    const { op, property, srsName } = spec;
    if (COMPARISONS.includes(op)) {
      const value = spec.other ? filters.property(spec.other) : spec.value;
      return filters[op](operandOf(spec), value, { matchCase: spec.matchCase });
    }
    switch (op) {
      case "and":
      case "or":
        return filters[op](...spec.filters.map(predicateOf));
      case "not":
        return filters.not(predicateOf(spec.filter));
      case "between":
        return filters.between(property, spec.lower, spec.upper);
      case "isNull":
        return filters.isNull(property);
      case "like":
        return filters.like(property, spec.pattern);
      case "containsText":
        return filters.like(property, `*${filters.likeText(spec.text)}*`);
      case "ids":
        return filters.hasId(...spec.ids);
      case "box":
        return filters.inBox(spec.box, { property, srsName });
      case "spatial":
        return filters.spatial(spec.relation, property, spec.geometry, { srsName });
      case "distance":
        return filters.withinDistance(property, spec.geometry, spec.distance, {
          srsName,
          unit: spec.unit,
        });
      case "during":
        return filters.temporal("During", property, { start: spec.start, end: spec.end });
      case "after":
        return filters.temporal("After", property, spec.time);
      default:
        return missing(op);
    }
  }
  const filterXml = (spec) => filters.filterXml(predicateOf(spec), saxAdapter);

  function actionOf({ kind, feature, properties, filter }) {
    const { featureTypes } = parseFeatureTypes(SCHEMA, saxAdapter);
    const { fields } = featureTypes[0];
    const options = { typeName: "ex:roads", namespace: NAMESPACE, fields };
    switch (kind) {
      case "insert":
        // The type of the schema has several surfaces, so a case that wants a point says what it has.
        return changes.insert(
          feature,
          feature.geometry?.type === "Point"
            ? { ...options, fields: undefined, geometryName: "geom" }
            : options,
        );
      case "replace":
        return changes.replace(feature, predicateOf(filter), options);
      case "delete":
        return changes.remove("ex:roads", predicateOf(filter));
      default:
        return changes.update(
          "ex:roads",
          Object.fromEntries(
            Object.entries(properties).map(([name, value]) => [`ex:${name}`, value]),
          ),
          filter && predicateOf(filter),
        );
    }
  }

  return {
    capabilities(xml) {
      const document = read(xml);
      const { ServiceIdentification, ServiceProvider, FeatureTypeList } = document;
      const operation = parser.findOperation(document, "GetFeature");
      const { Spatial_Capabilities: spatial, Temporal_Capabilities: temporal } =
        document.Filter_Capabilities ?? {};
      return {
        types: FeatureTypeList?.FeatureType.map((type) => {
          const [box] = type.WGS84BoundingBox ?? [];
          return {
            name: type.Name,
            title: type.Title?.[0]?.value,
            abstract: type.Abstract?.[0]?.value,
            keywords: type.Keywords?.flatMap(({ Keyword }) => Keyword.map(({ value }) => value)),
            defaultCrs: type.DefaultCRS,
            otherCrs: type.OtherCRS,
            box: box && [...box.LowerCorner, ...box.UpperCorner],
          };
        }),
        title: ServiceIdentification?.Title?.[0]?.value,
        provider: ServiceProvider?.ProviderName,
        getUrl: operation?.getUrl,
        postUrl: operation?.postUrl,
        formats: operation?.formats,
        countDefault: document.OperationsMetadata?.Constraint?.find(
          ({ name }) => name === "CountDefault",
        )?.DefaultValue?.value,
        spatial: spatial?.SpatialOperators.SpatialOperator.map(({ name }) => name),
        temporal: temporal?.TemporalOperators.TemporalOperator.map(({ name }) => name),
      };
    },
    names: (xml) => read(xml).FeatureTypeList.FeatureType.map(({ Name }) => Name),
    rewrite: (xml) => parser.buildCapabilities(read(xml), saxAdapter),
    fields: (xml) =>
      Object.fromEntries(
        parseFeatureTypes(xml, saxAdapter).featureTypes.map(({ name, fields }) => [name, fields]),
      ),
    getFeatureUrl({ hits, filter, capabilities = WHOLE, ...options }) {
      const { getUrl } = parser.findOperation(read(capabilities), "GetFeature");
      return request.getFeatureUrl(getUrl, {
        ...options,
        hitsOnly: hits,
        filter: filter && filterXml(filter),
      });
    },
    getFeatureXml: ({ filter, hits, namespaces = { ex: NAMESPACE }, ...options }) =>
      filters.getFeatureXml(
        { ...options, hitsOnly: hits, filter: filter && predicateOf(filter) },
        saxAdapter,
        { namespaces },
      ),
    describeUrl: (typeNames) => request.describeFeatureTypeUrl(GET_URL, { typeNames }),
    propertyValueUrl: ({ typeName, property }) =>
      request.getPropertyValueUrl(GET_URL, { typeName, valueReference: property }),
    storedQueryUrl: (options) => request.storedQueryUrl(GET_URL, options),
    filter: filterXml,
    resultInfo: (xml) => parser.parseResultInfo(xml, saxAdapter),
    nextStart: (page, xml) =>
      request.nextStartIndex(page, parser.parseResultInfo(xml, saxAdapter)) ?? "none",
    /** With the package that its README names for this. */
    async features(xml) {
      const { toGeoJson } = await import("@gml-ts/geojson");
      const { parseGml } = await import("@gml-ts/parser");
      parser.parseResultInfo(xml, saxAdapter);
      return toGeoJson(parseGml(xml, saxAdapter)).features;
    },
    storedQueries: (xml) => parser.parseStoredQueries(xml, saxAdapter).map(({ id }) => id),
    storedQueryParameters: (xml) =>
      parser.parseStoredQueryDescriptions(xml, saxAdapter)[0].Parameter.map(({ name }) => name),
    transaction: (actions) =>
      changes.transactionXml(actions.map(actionOf), saxAdapter, { namespaces: { ex: NAMESPACE } }),
    transactionResult(xml) {
      const response = parser.parseTransactionResponse(xml, saxAdapter);
      return {
        ids: changes.insertedIds(response),
        updated: Number(response.TransactionSummary.totalUpdated),
      };
    },
    exception: (xml) =>
      parser
        .parseException(xml, saxAdapter)
        .Exception.map(({ exceptionCode, ExceptionText = [] }) =>
          [exceptionCode, ...ExceptionText].join(" "),
        )
        .join("\n"),
  };
}
