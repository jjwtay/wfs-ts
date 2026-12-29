/**
 * The cases: what is asked of every library, and the right answer, worked out by hand from the
 * documents and from the text of WFS 2.0 and FES 2.0. Each `ask` gets the functions of a library, see
 * `tools.mjs`. XML is compared by what it says, see `xml.mjs`.
 */
import * as documents from "./documents.mjs";
import { crsOf, read } from "./xml.mjs";

export const DEGREES = "urn:ogc:def:crs:EPSG::4326";
const MERCATOR = "urn:ogc:def:crs:EPSG::3857";
const LAEA = "urn:ogc:def:crs:EPSG::3035";
const NAMESPACES =
  'xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ex="http://example.com/ex" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';

// Reading --------------------------------------------------------------------

const whole =
  (pick, xml = documents.WHOLE) =>
  async (tool) =>
    pick(await tool.capabilities(xml));
const type = (name, pick, xml) =>
  whole(({ types }) => {
    const found = types?.find((one) => one.name === name);
    return found === undefined ? undefined : pick(found);
  }, xml);
const roads = (pick, xml) => type("ex:roads", pick, xml);
const names = (xml) => whole(({ types }) => types?.map(({ name }) => name), xml);

const fields =
  (pick, xml = documents.SCHEMA, name = "roads") =>
  async (tool) => {
    const all = (await tool.fields(xml))[name];
    return all === undefined ? undefined : pick(all);
  };
const types = (wanted) => (all) =>
  Object.fromEntries(
    all.filter(({ name }) => wanted.includes(name)).map((one) => [one.name, one.type]),
  );
const geometry = (all) => {
  const { name, geometryType } = all.find((one) => one.type === "geometry") ?? {};
  return name && [name, geometryType];
};
/** Without a height of 0, which OpenLayers adds. */
const flat = (feature) => {
  const visit = (one) =>
    typeof one[0] === "number" ? (one[2] === 0 ? one.slice(0, 2) : one) : one.map(visit);
  const { geometry: shape } = feature;
  return shape?.coordinates
    ? { ...feature, geometry: { ...shape, coordinates: visit(shape.coordinates) } }
    : feature;
};
const features = (pick, xml) => async (tool) => {
  const all = await tool.features(xml);
  return all === undefined ? undefined : pick(all.map(flat));
};

// URLs -----------------------------------------------------------------------

const isMark = (value) => value === undefined || value === "by hand";
/** The parameters of a URL, with their names in capitals, and what is before them. */
function parametersOf(url) {
  const { origin, pathname, searchParams } = new URL(url);
  const all = Object.fromEntries(
    [...searchParams].map(([name, value]) => [name.toUpperCase(), value]),
  );
  const sort = all.SORTBY?.replaceAll(/ D(?=,|$)/g, " DESC").replaceAll(/ (?:A|ASC)(?=,|$)/g, "");
  return { ...all, ...(sort && { SORTBY: sort }), address: origin + pathname };
}
const url = (method, options, wanted) => async (tool) => {
  const result = await tool[method](options);
  if (isMark(result)) {
    return result;
  }
  const parameters = parametersOf(result);
  return Object.fromEntries(wanted.map((name) => [name, parameters[name]]));
};
const ROADS = { typeName: "ex:roads" };
const getFeature = (options, ...wanted) => url("getFeatureUrl", { ...ROADS, ...options }, wanted);
/** A box as four numbers and the system. */
const box = (options) => async (tool) => {
  const result = await getFeature(options, "BBOX")(tool);
  if (isMark(result)) {
    return result;
  }
  const [west, south, east, north, crs] = result.BBOX.split(",");
  return [...[west, south, east, north].map(Number), crsOf(crs)];
};

// XML ------------------------------------------------------------------------

const xml = (ask, expected, name) => ({
  ask: async (tool) => {
    const result = await ask(tool);
    if (isMark(result)) {
      return result;
    }
    try {
      return read(result, name);
    } catch (error) {
      return `cannot be read, ${error.message}: ${result}`;
    }
  },
  expected: read(expected, name),
});
const filter = (spec, expected) =>
  xml(
    (tool) => tool.filter(spec),
    `<fes:Filter ${NAMESPACES}>${expected}</fes:Filter>`,
    "fes:Filter",
  );
const reference = (name) => `<fes:ValueReference>${name}</fes:ValueReference>`;
const literal = (text) => `<fes:Literal>${text}</fes:Literal>`;
const compare = (operator, name, text) =>
  `<fes:PropertyIs${operator}>${reference(name)}${literal(text)}</fes:PropertyIs${operator}>`;
const LANES = { op: "greaterThan", property: "ex:lanes", value: 2 };
const LANES_XML = compare("GreaterThan", "ex:lanes", "2");
const OPEN = { op: "equalTo", property: "ex:name", value: "A2" };
const OPEN_XML = compare("EqualTo", "ex:name", "A2");
const CLOSED = { op: "equalTo", property: "ex:status", value: "closed" };
const CLOSED_XML = compare("EqualTo", "ex:status", "closed");

const HOLE = {
  type: "Polygon",
  coordinates: [
    [
      [3, 50],
      [7, 50],
      [7, 54],
      [3, 50],
    ],
    [
      [5, 51],
      [6, 52],
      [6, 51],
      [5, 51],
    ],
  ],
};
const ring = (kind, positions) =>
  `<gml:${kind}><gml:LinearRing><gml:posList>${positions}</gml:posList></gml:LinearRing></gml:${kind}>`;
const HOLE_XML = `<gml:Polygon srsName="${DEGREES}">${ring("exterior", "50 3 50 7 54 7 50 3")}${ring("interior", "51 5 52 6 51 6 51 5")}</gml:Polygon>`;
const SQUARE = {
  type: "Polygon",
  coordinates: [
    [
      [1, 2],
      [3, 2],
      [3, 4],
      [1, 2],
    ],
  ],
};
const POINT = { type: "Point", coordinates: [5, 52] };
const POINT_XML = `<gml:Point srsName="${DEGREES}"><gml:pos>52 5</gml:pos></gml:Point>`;
const spatial = (relation, shape = POINT, more = {}) => ({
  op: "spatial",
  relation,
  property: "ex:geom",
  geometry: shape,
  srsName: DEGREES,
  ...more,
});
const spatialXml = (relation, inner = POINT_XML) =>
  `<fes:${relation}>${reference("ex:geom")}${inner}</fes:${relation}>`;
const envelope = (srsName, lower, upper) =>
  `<gml:Envelope srsName="${srsName}"><gml:lowerCorner>${lower}</gml:lowerCorner><gml:upperCorner>${upper}</gml:upperCorner></gml:Envelope>`;
const [START, END] = ["2026-01-02T00:00:00Z", "2026-02-02T00:00:00Z"];
const MOMENT = (time) =>
  `<gml:TimeInstant><gml:timePosition>${time}</gml:timePosition></gml:TimeInstant>`;

const getFeatureXml = (options, expected) =>
  xml(
    (tool) => tool.getFeatureXml({ ...ROADS, ...options }),
    `<wfs:GetFeature ${NAMESPACES} service="WFS" version="2.0.0" ${expected}</wfs:GetFeature>`,
  );

// Changes --------------------------------------------------------------------

const change = (actions, expected, name = "wfs:Transaction") =>
  xml(
    (tool) => tool.transaction(actions),
    `<wfs:Transaction ${NAMESPACES} service="WFS" version="2.0.0">${expected}</wfs:Transaction>`,
    name,
  );
const FEATURE = { type: "Feature", properties: { name: "A & B" }, geometry: POINT };
const ID = '<fes:Filter><fes:ResourceId rid="roads.7"/></fes:Filter>';
const property = (name, value = "") =>
  `<wfs:Property><wfs:ValueReference>ex:${name}</wfs:ValueReference>${value && `<wfs:Value>${value}</wfs:Value>`}</wfs:Property>`;
const update = (properties, inner = ID) =>
  `<wfs:Update typeName="ex:roads">${properties}${inner}</wfs:Update>`;
const BY_ID = { op: "ids", ids: ["roads.7"] };

// Errors ---------------------------------------------------------------------

const exception = (document, pattern) => ({
  ask: async (tool) => {
    const text = await tool.exception(document);
    return text === undefined ? undefined : pattern.test(text) || text;
  },
  expected: true,
});
/** Whether an answer that is not what was asked for is told, and with what the server says. */
const instead = (method, document) => async (tool) => {
  try {
    const result = await tool[method](document);
    return result === undefined ? undefined : `gives ${JSON.stringify(result).slice(0, 100)}`;
  } catch (error) {
    if (error.name === "Missing" || /^tool\S* is not a function/.test(error.message)) {
      throw error;
    }
    const said = `${error.message} ${JSON.stringify(error)} ${JSON.stringify(error.exceptions)}`;
    return /No type x/.test(said) ? "says why" : "throws";
  }
};
const throws = (method, document) => async (tool) => {
  const result = await instead(method, document)(tool);
  return result === "says why" ? "throws" : result;
};

export const CASES = {
  capabilities: {
    "names of the types": { ask: names(), expected: ["ex:roads", "ex:trees"] },
    "the only type": { ask: names(documents.ONE_TYPE), expected: ["ex:roads"] },
    "elements with another prefix": {
      ask: names(documents.PREFIXED),
      expected: ["ex:roads", "ex:trees"],
    },
    "a title with an entity": { ask: roads(({ title }) => title), expected: "Roads & paths" },
    "a title that looks like a number": {
      ask: type("ex:trees", ({ title }) => title),
      expected: "2010.50",
    },
    "an abstract in CDATA": {
      ask: roads(({ abstract }) => abstract),
      expected: "All <b>roads</b>",
    },
    keywords: { ask: roads(({ keywords }) => keywords), expected: ["path", "road"] },
    "default system of coordinates": {
      ask: roads(({ defaultCrs }) => crsOf(defaultCrs)),
      expected: "EPSG:28992",
    },
    "other systems of coordinates": {
      ask: roads(({ otherCrs }) => otherCrs?.map(crsOf)),
      expected: ["EPSG:3857", "EPSG:4326"],
    },
    "geographic box": { ask: roads((one) => one.box), expected: [3.2, 50.7, 7.2, 53.6] },
    "title of the service": { ask: whole(({ title }) => title), expected: "Data of the city" },
    "name of the provider": { ask: whole(({ provider }) => provider), expected: "The city" },
    "where features are asked for": {
      ask: whole(({ getUrl }) => getUrl),
      expected: documents.GET_URL,
    },
    "where XML is sent": { ask: whole(({ postUrl }) => postUrl), expected: documents.POST_URL },
    "formats of features": {
      ask: whole(({ formats }) => formats),
      expected: ["application/gml+xml; version=3.2", "application/json"],
    },
    "most features in an answer": {
      ask: whole(({ countDefault }) => countDefault && Number(countDefault)),
      expected: 1000,
    },
    "spatial operators": { ask: whole((one) => one.spatial), expected: ["BBOX", "Within"] },
    "temporal operators": { ask: whole((one) => one.temporal), expected: ["During"] },
    "a type with a bad box, and a good one": {
      ask: names(documents.INVALID),
      expected: ["ex:bad", "ex:roads"],
    },
    "a provider without a contact": {
      ask: whole(({ provider }) => provider, documents.NO_CONTACT),
      expected: "The city",
    },
    "WFS 1.1.0": { ask: names(documents.OLD), expected: ["ex:roads"] },
    "WFS 1.0.0": { ask: names(documents.OLDEST), expected: ["ex:roads"] },
  },
  schemas: {
    "names of the properties": {
      ask: fields((all) => all.map(({ name }) => name)),
      expected: ["built", "geom", "lanes", "name", "open", "seen", "width"],
    },
    "texts, numbers and booleans": {
      ask: fields(types(["name", "lanes", "width", "open"])),
      expected: { name: "string", lanes: "integer", width: "number", open: "boolean" },
    },
    "a date and a time": {
      ask: fields(types(["built", "seen"])),
      expected: { built: "date", seen: "dateTime" },
    },
    "geometry, of more than one surface": {
      ask: fields(geometry),
      expected: ["geom", "MultiPolygon"],
    },
    "which properties have to be there": {
      ask: fields((all) =>
        all.some(({ required }) => required !== undefined)
          ? all.filter(({ required }) => required).map(({ name }) => name)
          : undefined,
      ),
      expected: ["name"],
    },
    "two types in one document": {
      ask: async (tool) => {
        const all = await tool.fields(documents.TWO_SCHEMAS);
        return ["roads", "trees"].map((name) => all[name]?.length);
      },
      expected: [7, 2],
    },
    "properties whose types are written in them": {
      ask: fields((all) => all.map(({ name }) => name), documents.INLINE_SCHEMA),
      expected: ["code", "geom", "surface"],
    },
    "the values that a property can have": {
      ask: fields(
        (all) => all.find(({ name }) => name === "surface")?.values,
        documents.INLINE_SCHEMA,
      ),
      expected: ["asphalt", "gravel"],
    },
    "geometry, a curve": {
      ask: fields(geometry, documents.INLINE_SCHEMA),
      expected: ["geom", "LineString"],
    },
    "other prefixes": {
      ask: fields(
        (all) => [geometry(all)?.[0], all.find(({ name }) => name === "lanes")?.type],
        documents.UNPREFIXED_SCHEMA,
      ),
      expected: ["geom", "integer"],
    },
  },
  requests: {
    "a URL that has parameters": {
      ask: getFeature({}, "address", "MAP", "SERVICE", "REQUEST", "VERSION", "TYPENAMES"),
      expected: {
        address: "https://example.com/wfs",
        MAP: "a",
        SERVICE: "WFS",
        REQUEST: "GetFeature",
        VERSION: "2.0.0",
        TYPENAMES: "ex:roads",
      },
    },
    "a box in degrees, latitude first": {
      ask: box({ srsName: DEGREES, bbox: [3, 50, 7, 54] }),
      expected: [50, 3, 54, 7, "EPSG:4326"],
    },
    "a box in web mercator, x first": {
      ask: box({ srsName: MERCATOR, bbox: [1, 2, 3, 4] }),
      expected: [1, 2, 3, 4, "EPSG:3857"],
    },
    "a box in EPSG:3035, north first": {
      ask: box({ srsName: LAEA, bbox: [1, 2, 3, 4] }),
      expected: [2, 1, 4, 3, "EPSG:3035"],
    },
    "a page": {
      ask: getFeature({ count: 10, startIndex: 20 }, "COUNT", "STARTINDEX"),
      expected: { COUNT: "10", STARTINDEX: "20" },
    },
    "sorted by two properties": {
      ask: getFeature(
        { sortBy: [{ property: "name" }, { property: "lanes", descending: true }] },
        "SORTBY",
      ),
      expected: { SORTBY: "name,lanes DESC" },
    },
    "some properties": {
      ask: getFeature({ propertyNames: ["name", "geom"] }, "PROPERTYNAME"),
      expected: { PROPERTYNAME: "name,geom" },
    },
    "only the number of features": {
      ask: getFeature({ hits: true }, "RESULTTYPE"),
      expected: { RESULTTYPE: "hits" },
    },
    "a filter in the URL": xml(async (tool) => {
      const result = await tool.getFeatureUrl({ ...ROADS, filter: LANES });
      return isMark(result) ? result : parametersOf(result).FILTER;
    }, `<fes:Filter ${NAMESPACES}>${LANES_XML}</fes:Filter>`),
    "a parameter of the server": {
      ask: getFeature({ params: { CQL_FILTER: "a = 'b&c'" } }, "CQL_FILTER"),
      expected: { CQL_FILTER: "a = 'b&c'" },
    },
    "the schema of a type": {
      // The standard says TYPENAME. Every server that was asked takes both.
      ask: async (tool) => {
        const result = await url(
          "describeUrl",
          ["ex:roads"],
          ["REQUEST", "TYPENAME", "TYPENAMES"],
        )(tool);
        return result && { REQUEST: result.REQUEST, TYPENAME: result.TYPENAME ?? result.TYPENAMES };
      },
      expected: { REQUEST: "DescribeFeatureType", TYPENAME: "ex:roads" },
    },
    "the values of a property": {
      ask: url("propertyValueUrl", { ...ROADS, property: "ex:name" }, [
        "REQUEST",
        "VALUEREFERENCE",
      ]),
      expected: { REQUEST: "GetPropertyValue", VALUEREFERENCE: "ex:name" },
    },
    "a stored query": {
      ask: url("storedQueryUrl", { id: "near", parameters: { lon: 5, lat: 52 } }, [
        "REQUEST",
        "STOREDQUERY_ID",
        "LON",
        "LAT",
      ]),
      expected: { REQUEST: "GetFeature", STOREDQUERY_ID: "near", LON: "5", LAT: "52" },
    },
    "XML with a filter, sorted, and a page": getFeatureXml(
      {
        filter: LANES,
        sortBy: [{ property: "ex:name", descending: true }],
        count: 10,
        startIndex: 20,
        srsName: DEGREES,
      },
      `count="10" startIndex="20"><wfs:Query typeNames="ex:roads" srsName="${DEGREES}"><fes:Filter>${LANES_XML}</fes:Filter><fes:SortBy><fes:SortProperty>${reference("ex:name")}<fes:SortOrder>DESC</fes:SortOrder></fes:SortProperty></fes:SortBy></wfs:Query>`,
    ),
    "XML with some properties": getFeatureXml(
      { propertyNames: ["ex:name"] },
      '><wfs:Query typeNames="ex:roads"><wfs:PropertyName>ex:name</wfs:PropertyName></wfs:Query>',
    ),
    "features that are locked": xml(
      (tool) => tool.lockXml({ ...ROADS, filter: BY_ID, expiry: 5 }),
      `<wfs:LockFeature ${NAMESPACES} service="WFS" version="2.0.0" expiry="5"><wfs:Query typeNames="ex:roads">${ID}</wfs:Query></wfs:LockFeature>`,
    ),
  },
  filters: {
    "text that needs care": filter(
      { ...OPEN, value: "A & <B>" },
      compare("EqualTo", "ex:name", "A &amp; &lt;B&gt;"),
    ),
    "not equal": filter({ ...OPEN, op: "notEqualTo" }, compare("NotEqualTo", "ex:name", "A2")),
    "at least a number": filter(
      { ...LANES, op: "atLeast" },
      compare("GreaterThanOrEqualTo", "ex:lanes", "2"),
    ),
    "a boolean": filter(
      { op: "equalTo", property: "ex:open", value: true },
      compare("EqualTo", "ex:open", "true"),
    ),
    "in any case of letters": filter(
      { ...OPEN, matchCase: false },
      OPEN_XML.replace("EqualTo>", 'EqualTo matchCase="false">'),
    ),
    between: filter(
      { op: "between", property: "ex:lanes", lower: 2, upper: 4 },
      `<fes:PropertyIsBetween>${reference("ex:lanes")}<fes:LowerBoundary>${literal(2)}</fes:LowerBoundary><fes:UpperBoundary>${literal(4)}</fes:UpperBoundary></fes:PropertyIsBetween>`,
    ),
    "no value": filter(
      { op: "isNull", property: "ex:name" },
      `<fes:PropertyIsNull>${reference("ex:name")}</fes:PropertyIsNull>`,
    ),
    "a pattern": filter(
      { op: "like", property: "ex:name", pattern: "A*" },
      `<fes:PropertyIsLike wildCard="*" singleChar="?" escapeChar="\\">${reference("ex:name")}${literal("A*")}</fes:PropertyIsLike>`,
    ),
    "text of a user in a pattern, with a *": filter(
      { op: "containsText", property: "ex:name", text: "5*" },
      `<fes:PropertyIsLike wildCard="*" singleChar="?" escapeChar="\\">${reference("ex:name")}${literal("*5\\**")}</fes:PropertyIsLike>`,
    ),
    "two properties": filter(
      { op: "lessThan", property: "ex:min", other: "ex:max" },
      `<fes:PropertyIsLessThan>${reference("ex:min")}${reference("ex:max")}</fes:PropertyIsLessThan>`,
    ),
    "a function of the server": filter(
      { op: "greaterThan", call: ["strLength", "ex:name"], value: 5 },
      `<fes:PropertyIsGreaterThan><fes:Function name="strLength">${reference("ex:name")}</fes:Function>${literal(5)}</fes:PropertyIsGreaterThan>`,
    ),
    "and, or, not": filter(
      { op: "and", filters: [LANES, { op: "or", filters: [OPEN, { op: "not", filter: CLOSED }] }] },
      `<fes:And>${LANES_XML}<fes:Or>${OPEN_XML}<fes:Not>${CLOSED_XML}</fes:Not></fes:Or></fes:And>`,
    ),
    "two identifiers": filter(
      { op: "ids", ids: ["roads.1", "roads.2"] },
      '<fes:ResourceId rid="roads.1"/><fes:ResourceId rid="roads.2"/>',
    ),
    "a box in degrees": filter(
      { op: "box", property: "ex:geom", box: [3, 50, 7, 54], srsName: DEGREES },
      spatialXml("BBOX", envelope(DEGREES, "50 3", "54 7")),
    ),
    "a box in web mercator": filter(
      { op: "box", property: "ex:geom", box: [1, 2, 3, 4], srsName: MERCATOR },
      spatialXml("BBOX", envelope(MERCATOR, "1 2", "3 4")),
    ),
    "within a polygon with a hole, in degrees": filter(
      spatial("Within", HOLE),
      spatialXml("Within", HOLE_XML),
    ),
    "a polygon in web mercator": filter(
      spatial("Intersects", SQUARE, { srsName: MERCATOR }),
      spatialXml(
        "Intersects",
        `<gml:Polygon srsName="${MERCATOR}">${ring("exterior", "1 2 3 2 3 4 1 2")}</gml:Polygon>`,
      ),
    ),
    "a polygon in EPSG:3035, north first": filter(
      spatial("Intersects", SQUARE, { srsName: LAEA }),
      spatialXml(
        "Intersects",
        `<gml:Polygon srsName="${LAEA}">${ring("exterior", "2 1 2 3 4 3 2 1")}</gml:Polygon>`,
      ),
    ),
    "two polygons as one geometry": filter(
      spatial(
        "Intersects",
        { type: "MultiPolygon", coordinates: [SQUARE.coordinates, SQUARE.coordinates] },
        { srsName: MERCATOR },
      ),
      spatialXml(
        "Intersects",
        `<gml:MultiSurface srsName="${MERCATOR}">${`<gml:surfaceMember><gml:Polygon>${ring("exterior", "1 2 3 2 3 4 1 2")}</gml:Polygon></gml:surfaceMember>`.repeat(2)}</gml:MultiSurface>`,
      ),
    ),
    touches: filter(spatial("Touches"), spatialXml("Touches")),
    "within a distance": filter(
      { ...spatial("DWithin"), op: "distance", distance: 100, unit: "m" },
      spatialXml("DWithin", `${POINT_XML}<fes:Distance uom="m">100</fes:Distance>`),
    ),
    "during a period": filter(
      { op: "during", property: "ex:seen", start: START, end: END },
      `<fes:During>${reference("ex:seen")}<gml:TimePeriod><gml:beginPosition>${START}</gml:beginPosition><gml:endPosition>${END}</gml:endPosition></gml:TimePeriod></fes:During>`,
    ),
    "after a moment": filter(
      { op: "after", property: "ex:seen", time: START },
      `<fes:After>${reference("ex:seen")}${MOMENT(START)}</fes:After>`,
    ),
  },
  answers: {
    "how many features there are": {
      ask: async (tool) => (await tool.resultInfo(documents.POINTS))?.matched,
      expected: 5,
    },
    "only their number": {
      ask: async (tool) => (await tool.resultInfo(documents.HITS))?.matched,
      expected: 1234,
    },
    "that the server did not count": {
      ask: async (tool) => {
        const info = await tool.resultInfo(documents.UNKNOWN);
        return info && (Number.isFinite(info.matched) ? info.matched : "not known");
      },
      expected: "not known",
    },
    "that there is a next page, without a link": {
      ask: (tool) => tool.nextStart({ startIndex: 0, count: 2 }, documents.FIRST),
      expected: 2,
    },
    "that there is none, with a link": {
      ask: (tool) => tool.nextStart({ startIndex: 2, count: 2 }, documents.LAST),
      expected: "none",
    },
    "identifiers of the features": {
      ask: features((all) => all.map(({ id }) => id), documents.POINTS),
      expected: ["roads.1", "roads.2"],
    },
    "a text with an entity": {
      ask: features(([one]) => one?.properties.name, documents.POINTS),
      expected: "A & B",
    },
    "a text that looks like a number": {
      ask: features((all) => all[1]?.properties.name, documents.POINTS),
      expected: "0012",
    },
    "a point in degrees": {
      ask: features(([one]) => one?.geometry, documents.POINTS),
      expected: POINT,
    },
    "a surface with a hole": {
      ask: features(([one]) => one?.geometry?.coordinates, documents.AREA),
      expected: [HOLE.coordinates],
    },
    "a curve of segments": {
      ask: features(([one]) => one?.geometry?.coordinates, documents.CURVE),
      expected: [
        [3, 50],
        [4, 51],
        [4, 52],
      ],
    },
    "the values of a property": {
      ask: (tool) => tool.values(documents.VALUES),
      expected: ["A2", "A4"],
    },
    "identifiers of the stored queries": {
      ask: async (tool) => tool.storedQueries(documents.STORED_QUERIES),
      expected: ["near", "urn:ogc:def:query:OGC-WFS::GetFeatureById"],
    },
    "parameters of a stored query": {
      ask: async (tool) => tool.storedQueryParameters(documents.STORED_QUERY),
      expected: ["lat", "lon"],
    },
  },
  changes: {
    insert: change(
      [{ kind: "insert", feature: FEATURE }],
      `<wfs:Insert><ex:roads><ex:name>A &amp; B</ex:name><ex:geom>${POINT_XML}</ex:geom></ex:roads></wfs:Insert>`,
    ),
    "insert, in the order of the schema": change(
      [
        {
          kind: "insert",
          feature: { ...FEATURE, geometry: null, properties: { lanes: 2, name: "A" } },
        },
      ],
      "<wfs:Insert><ex:roads><ex:name>A</ex:name><ex:lanes>2</ex:lanes></ex:roads></wfs:Insert>",
    ),
    "insert a polygon where the type has several": change(
      [{ kind: "insert", feature: { ...FEATURE, properties: {}, geometry: HOLE }, areas: true }],
      `<wfs:Insert><ex:roads><ex:geom><gml:MultiSurface srsName="${DEGREES}"><gml:surfaceMember>${HOLE_XML}</gml:surfaceMember></gml:MultiSurface></ex:geom></ex:roads></wfs:Insert>`,
    ),
    "update by an identifier": change(
      [{ kind: "update", properties: { name: "C" }, filter: BY_ID }],
      update(property("name", "C")),
    ),
    "update to no value": change(
      [{ kind: "update", properties: { name: null }, filter: BY_ID }],
      update(property("name")),
    ),
    "update of a geometry": change(
      [{ kind: "update", properties: { geom: POINT }, filter: BY_ID }],
      update(property("geom", POINT_XML)),
    ),
    "update by a filter": change(
      [{ kind: "update", properties: { name: "C" }, filter: LANES }],
      update(property("name", "C"), `<fes:Filter>${LANES_XML}</fes:Filter>`),
    ),
    "update without a filter is refused": {
      ask: async (tool) => {
        try {
          return `gives ${await tool.transaction([{ kind: "update", properties: { name: "C" } }])}`;
        } catch (error) {
          if (error.name === "Missing" || /^tool\S* is not a function/.test(error.message)) {
            throw error;
          }
          return "refused";
        }
      },
      expected: "refused",
    },
    replace: change(
      [{ kind: "replace", feature: { ...FEATURE, geometry: null }, filter: BY_ID }],
      `<wfs:Replace><ex:roads><ex:name>A &amp; B</ex:name></ex:roads>${ID}</wfs:Replace>`,
    ),
    "delete by an identifier": change(
      [{ kind: "delete", filter: BY_ID }],
      `<wfs:Delete typeName="ex:roads">${ID}</wfs:Delete>`,
    ),
    "delete by a filter": change(
      [{ kind: "delete", filter: CLOSED }],
      `<wfs:Delete typeName="ex:roads"><fes:Filter>${CLOSED_XML}</fes:Filter></wfs:Delete>`,
    ),
    "identifiers of the new features": {
      ask: async (tool) => (await tool.transactionResult(documents.TRANSACTION_RESPONSE)).ids,
      expected: ["roads.7", "roads.8"],
    },
    "how many were changed": {
      ask: async (tool) => (await tool.transactionResult(documents.TRANSACTION_RESPONSE)).updated,
      expected: 3,
    },
  },
  errors: {
    "text of an exception": exception(documents.EXCEPTION, /No type x/),
    "code of an exception": exception(documents.EXCEPTION, /InvalidParameterValue/),
    "both of two exceptions": exception(documents.TWO_EXCEPTIONS, /No type x[^]*Try later/),
    "one of OWS 1.0": exception(documents.OLD_EXCEPTION, /No type x/),
    "one of WFS 1.0.0": exception(documents.OLDEST_EXCEPTION, /No type x/),
    "an exception in place of capabilities": {
      ask: instead("capabilities", documents.EXCEPTION),
      expected: "says why",
    },
    "an exception in place of features": {
      ask: instead("features", documents.EXCEPTION),
      expected: "says why",
    },
    "an exception in place of a schema": {
      ask: instead("fields", documents.EXCEPTION),
      expected: "says why",
    },
    "an exception after changes": {
      ask: instead("transactionResult", documents.EXCEPTION),
      expected: "says why",
    },
    "a web page in place of capabilities": {
      ask: throws("capabilities", documents.HTML),
      expected: "throws",
    },
    "a web page in place of features": {
      ask: throws("features", documents.HTML),
      expected: "throws",
    },
  },
};
