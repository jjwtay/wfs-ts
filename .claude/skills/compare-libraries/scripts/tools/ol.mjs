import {
  byHand,
  escapePattern,
  GET_URL,
  isNorthFirst,
  missing,
  NAMESPACE,
  useDom,
  withParameters,
} from "./shared.mjs";

const load = async (path) => (await import(`ol/${path}.js`)).default;
const COMPARISONS = {
  equalTo: "equalTo",
  notEqualTo: "notEqualTo",
  lessThan: "lessThan",
  atMost: "lessThanOrEqualTo",
  greaterThan: "greaterThan",
  atLeast: "greaterThanOrEqualTo",
};
const RELATIONS = ["Intersects", "Within", "Contains", "Disjoint"];

const text = (node) => new XMLSerializer().serializeToString(node);

const typesOf = ({ FeatureTypeList: list }) => list?.FeatureType ?? list;

export async function loadOpenLayers() {
  await useDom();
  const [WFS, GML32, GeoJSON, Feature, DescribeFeatureType, WFSCapabilities] = await Promise.all([
    load("format/WFS"),
    load("format/GML32"),
    load("format/GeoJSON"),
    load("Feature"),
    import("ol-describe-feature-type").then((module) => module.default),
    import("ol-wfs-capabilities").then((module) => module.default),
  ]);
  const filters = await import("ol/format/filter.js");
  const { writeFilter } = await import("ol/format/WFS.js");
  const { register } = await import("ol/proj/proj4.js");
  const { default: proj4 } = await import("proj4");
  // It only knows two systems, and takes the others from proj4, with the order of the axes.
  const laea =
    "+proj=laea +lat_0=52 +lon_0=10 +x_0=4321000 +y_0=3210000 +ellps=GRS80 +units=m +no_defs +axis=neu";
  proj4.defs("urn:ogc:def:crs:EPSG::3035", laea);
  proj4.defs("EPSG:3035", laea);
  register(proj4);

  const VERSION = "2.0.0";
  const format = () => new WFS({ version: VERSION, gmlFormat: new GML32() });
  const geojson = new GeoJSON();

  function filterOf(spec) {
    const { op, property, srsName } = spec;
    if (op in COMPARISONS) {
      if (spec.other || spec.call) {
        return missing("only a property and a value");
      }
      return filters[COMPARISONS[op]](property, spec.value, spec.matchCase);
    }
    switch (op) {
      case "and":
      case "or":
        return filters[op](...spec.filters.map(filterOf));
      case "not":
        return filters.not(filterOf(spec.filter));
      case "between":
        return filters.between(property, spec.lower, spec.upper);
      case "isNull":
        return filters.isNull(property);
      case "like":
        return filters.like(property, spec.pattern, "*", "?", "\\");
      case "containsText":
        return byHand(escapePattern(spec.text));
      case "ids":
        return spec.ids.length === 1
          ? filters.resourceId(spec.ids[0])
          : filters.or(...spec.ids.map((id) => filters.resourceId(id)));
      case "box":
        // Other geometries it writes in the order of the axes, but not a box.
        return isNorthFirst(srsName)
          ? byHand("a box is written as it is given")
          : filters.bbox(property, spec.box, srsName);
      case "spatial": {
        const { relation, geometry } = spec;
        return RELATIONS.includes(relation)
          ? filters[relation.toLowerCase()](property, geojson.readGeometry(geometry), srsName)
          : missing(relation);
      }
      case "distance":
        return filters.dwithin(
          property,
          geojson.readGeometry(spec.geometry),
          spec.distance,
          spec.unit,
          srsName,
        );
      case "during":
        return filters.during(property, spec.start, spec.end);
      default:
        return missing(op);
    }
  }

  function getFeatureXml({
    namespaces = { ex: NAMESPACE },
    typeName,
    sortBy,
    filter,
    hits,
    ...options
  }) {
    if (sortBy) {
      return missing("sorting");
    }
    const [featurePrefix, name] = typeName.split(":");
    return text(
      format().writeGetFeature({
        ...options,
        featureNS: namespaces[featurePrefix],
        featurePrefix,
        featureTypes: [name],
        ...(hits && { resultType: "hits" }),
        ...(filter && { filter: filterOf(filter) }),
      }),
    );
  }

  function transaction([{ kind, feature, properties, filter, areas }]) {
    if (kind === "replace" || (filter && filter.op !== "ids") || (kind === "update" && !filter)) {
      return missing("only changes of features that have an identifier");
    }
    if (areas || Object.keys(feature?.properties ?? {}).length > 1) {
      return byHand("it does not know the schema");
    }
    const [id] = filter?.ids ?? [];
    // In an update the names are written as they are given, so with their prefix.
    const prefix = kind === "update" ? "ex:" : "";
    const { geom, ...own } = { ...feature?.properties, ...properties };
    const geometry = feature?.geometry ?? geom;
    const one = new Feature();
    one.setGeometryName(`${prefix}geom`);
    one.setId(id);
    for (const [name, value] of Object.entries(own)) {
      one.set(`${prefix}${name}`, value);
    }
    if (geometry) {
      one.setGeometry(geojson.readGeometry(geometry));
    }
    const lists = ["insert", "update", "delete"].map((name) => (name === kind ? [one] : []));
    const srsName = "urn:ogc:def:crs:EPSG::4326";
    return text(
      format().writeTransaction(...lists, {
        featureNS: NAMESPACE,
        featurePrefix: "ex",
        featureType: "roads",
        version: VERSION,
        srsName,
        gmlOptions: { srsName },
      }),
    );
  }

  const describe = new DescribeFeatureType();
  return {
    /** With `ol-wfs-capabilities`, since it has none itself. */
    capabilities(xml) {
      const document = new WFSCapabilities().read(xml);
      const { Operation = [], Constraint = [] } = document.OperationsMetadata ?? {};
      const getFeature = Operation.find(({ name }) => name === "GetFeature");
      const { Spatial_Capabilities: spatial, Temporal_Capabilities: temporal } =
        document.Filter_Capabilities ?? {};
      return {
        // Those of WFS 1 are one level deeper.
        types: typesOf(document)?.map((type) => {
          const box = type.WGS84BoundingBox;
          return {
            name: type.Name,
            title: type.Title,
            abstract: type.Abstract,
            keywords: type.Keywords,
            defaultCrs: type.DefaultCRS,
            otherCrs: type.OtherCRS && [type.OtherCRS].flat(),
            box: box?.LowerCorner && [...box.LowerCorner, ...box.UpperCorner],
          };
        }),
        title: document.ServiceIdentification?.Title,
        provider: document.ServiceProvider?.ProviderName,
        getUrl: getFeature?.DCP.HTTP.Get,
        postUrl: getFeature?.DCP.HTTP.Post,
        formats: getFeature?.Parameter?.find(({ name }) => name === "outputFormat")?.AllowedValues,
        countDefault: Constraint.find(({ name }) => name === "CountDefault")?.DefaultValue,
        spatial: spatial?.SpatialOperators,
        temporal: temporal?.TemporalOperators,
      };
    },
    names: (xml) => typesOf(new WFSCapabilities().read(xml)).map(({ Name }) => Name),
    /** With `ol-describe-feature-type`. */
    fields(xml) {
      const { featureTypes } = describe.readFormatted(xml);
      const GEOMETRIES = { MultiSurface: "MultiPolygon", Curve: "LineString", Surface: "Polygon" };
      const TYPES = { long: "integer", int: "integer", decimal: "number", double: "number" };
      return Object.fromEntries(
        featureTypes.map(({ typeName, properties }) => [
          typeName,
          properties.map(({ name, type, minOccurs }) => {
            const local = type.split(":").at(-1);
            const shape = /^(.*)PropertyType$/.exec(local)?.[1];
            return {
              name,
              type: shape ? "geometry" : (TYPES[local] ?? local),
              geometryType: GEOMETRIES[shape] ?? shape,
              required: Number(minOccurs) !== 0,
            };
          }),
        ]),
      );
    },
    /** It has no URLs, only XML. Its filter can go in one that the caller makes. */
    getFeatureUrl({ filter }) {
      return filter
        ? withParameters(GET_URL, { FILTER: text(writeFilter(filterOf(filter), VERSION)) })
        : undefined;
    },
    getFeatureXml,
    filter: (spec) => text(writeFilter(filterOf(spec), VERSION)),
    resultInfo(xml) {
      const metadata = format().readFeatureCollectionMetadata(xml);
      return { matched: metadata?.numberOfFeatures };
    },
    features(xml) {
      const all = format().readFeatures(xml);
      return JSON.parse(geojson.writeFeatures(all)).features;
    },
    transaction,
    transactionResult(xml) {
      const { insertIds, transactionSummary } = format().readTransactionResponse(xml);
      return { ids: insertIds, updated: transactionSummary?.totalUpdated };
    },
  };
}
