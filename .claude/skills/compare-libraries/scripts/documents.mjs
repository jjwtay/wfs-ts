/** The documents that the cases ask about. All are made up, with the structure that servers give theirs. */

const NAMESPACES =
  'xmlns:ows="http://www.opengis.net/ows/1.1" xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:ex="http://example.com/ex"';
const WFS = "http://www.opengis.net/wfs/2.0";
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';

/** Where the server takes requests that read, which has a parameter of its own, as MapServer does. */
export const GET_URL = "https://example.com/wfs?map=a";
export const POST_URL = "https://example.com/post";

// Capabilities ---------------------------------------------------------------

const parameter = (name, ...values) =>
  `<ows:Parameter name="${name}"><ows:AllowedValues>${values.map((value) => `<ows:Value>${value}</ows:Value>`).join("")}</ows:AllowedValues></ows:Parameter>`;
const operation = (name, more = "") =>
  `<ows:Operation name="${name}"><ows:DCP><ows:HTTP><ows:Get xlink:href="${GET_URL}"/><ows:Post xlink:href="${POST_URL}"/></ows:HTTP></ows:DCP>${more}</ows:Operation>`;
const OPERATIONS = `<ows:OperationsMetadata>${operation("GetCapabilities")}${operation("DescribeFeatureType")}${operation("GetFeature", parameter("outputFormat", "application/gml+xml; version=3.2", "application/json"))}${operation("Transaction")}${operation("ListStoredQueries")}<ows:Constraint name="CountDefault"><ows:NoValues/><ows:DefaultValue>1000</ows:DefaultValue></ows:Constraint></ows:OperationsMetadata>`;
const FILTERS = `<fes:Filter_Capabilities><fes:Conformance><fes:Constraint name="ImplementsQuery"><ows:NoValues/><ows:DefaultValue>TRUE</ows:DefaultValue></fes:Constraint></fes:Conformance><fes:Spatial_Capabilities><fes:GeometryOperands><fes:GeometryOperand name="gml:Point"/></fes:GeometryOperands><fes:SpatialOperators><fes:SpatialOperator name="BBOX"/><fes:SpatialOperator name="Within"/></fes:SpatialOperators></fes:Spatial_Capabilities><fes:Temporal_Capabilities><fes:TemporalOperands><fes:TemporalOperand name="gml:TimePeriod"/></fes:TemporalOperands><fes:TemporalOperators><fes:TemporalOperator name="During"/></fes:TemporalOperators></fes:Temporal_Capabilities></fes:Filter_Capabilities>`;

/** With WFS as the namespace without a prefix, as GeoServer has it. */
export const capabilities = (types) =>
  `${XML}<WFS_Capabilities xmlns="${WFS}" ${NAMESPACES} version="2.0.0"><ows:ServiceIdentification><ows:Title>Data of the city</ows:Title><ows:ServiceType>WFS</ows:ServiceType><ows:ServiceTypeVersion>2.0.0</ows:ServiceTypeVersion></ows:ServiceIdentification><ows:ServiceProvider><ows:ProviderName>The city</ows:ProviderName><ows:ServiceContact/></ows:ServiceProvider>${OPERATIONS}<FeatureTypeList>${types}</FeatureTypeList>${FILTERS}</WFS_Capabilities>`;

const BOX =
  "<ows:WGS84BoundingBox><ows:LowerCorner>3.2 50.7</ows:LowerCorner><ows:UpperCorner>7.2 53.6</ows:UpperCorner></ows:WGS84BoundingBox>";
const type = (name, { title = name, more = "", others = "", box = BOX } = {}) =>
  `<FeatureType><Name>${name}</Name><Title>${title}</Title>${more}<DefaultCRS>urn:ogc:def:crs:EPSG::28992</DefaultCRS>${others}${box}</FeatureType>`;
const ROADS = type("ex:roads", {
  title: "Roads &amp; paths",
  more: "<Abstract><![CDATA[All <b>roads</b>]]></Abstract><ows:Keywords><ows:Keyword>road</ows:Keyword><ows:Keyword>path</ows:Keyword></ows:Keywords>",
  others:
    "<OtherCRS>urn:ogc:def:crs:EPSG::4326</OtherCRS><OtherCRS>urn:ogc:def:crs:EPSG::3857</OtherCRS>",
});
export const WHOLE = capabilities(ROADS + type("ex:trees", { title: "2010.50" }));
/** Not valid: the contact is not optional. */
export const NO_CONTACT = WHOLE.replace("<ows:ServiceContact/>", "");
export const ONE_TYPE = capabilities(type("ex:roads"));
/** The same as `WHOLE`, with a prefix for WFS and none for OWS. */
export const PREFIXED = WHOLE.replaceAll(/<(\/?)([A-Z])/g, "<$1w:$2")
  .replaceAll("ows:", "")
  .replace('xmlns="', 'xmlns:w="')
  .replace('xmlns:ows="', 'xmlns="');
/** A type with a box that is not numbers, before a good one. */
export const INVALID = capabilities(
  type("ex:bad", { box: BOX.replace("3.2 50.7", "none none") }) + type("ex:roads"),
);
/** Those of WFS 1.1.0 and 1.0.0, which many servers have as well. */
export const OLD =
  '<?xml version="1.0"?><wfs:WFS_Capabilities version="1.1.0" xmlns:wfs="http://www.opengis.net/wfs" xmlns:ows="http://www.opengis.net/ows" xmlns:ogc="http://www.opengis.net/ogc" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:ex="http://example.com/ex"><ows:ServiceIdentification><ows:Title>Old</ows:Title><ows:ServiceType>WFS</ows:ServiceType><ows:ServiceTypeVersion>1.1.0</ows:ServiceTypeVersion></ows:ServiceIdentification><ows:OperationsMetadata><ows:Operation name="GetFeature"><ows:DCP><ows:HTTP><ows:Get xlink:href="https://example.com/wfs?map=a"/></ows:HTTP></ows:DCP></ows:Operation></ows:OperationsMetadata><wfs:FeatureTypeList><wfs:FeatureType><wfs:Name>ex:roads</wfs:Name><wfs:Title>Roads</wfs:Title><wfs:DefaultSRS>urn:x-ogc:def:crs:EPSG:4326</wfs:DefaultSRS><ows:WGS84BoundingBox><ows:LowerCorner>3 50</ows:LowerCorner><ows:UpperCorner>7 54</ows:UpperCorner></ows:WGS84BoundingBox></wfs:FeatureType></wfs:FeatureTypeList></wfs:WFS_Capabilities>';
export const OLDEST =
  '<?xml version="1.0"?><WFS_Capabilities version="1.0.0" xmlns="http://www.opengis.net/wfs" xmlns:ex="http://example.com/ex"><Service><Name>WFS</Name><Title>Oldest</Title><OnlineResource>https://example.com/wfs</OnlineResource></Service><Capability><Request><GetFeature><ResultFormat><GML2/></ResultFormat><DCPType><HTTP><Get onlineResource="https://example.com/wfs?map=a"/></HTTP></DCPType></GetFeature></Request></Capability><FeatureTypeList><FeatureType><Name>ex:roads</Name><Title>Roads</Title><SRS>EPSG:4326</SRS><LatLongBoundingBox minx="3" miny="50" maxx="7" maxy="54"/></FeatureType></FeatureTypeList></WFS_Capabilities>';

// Schemas of feature types ---------------------------------------------------

const schema = (content) =>
  `${XML}<xsd:schema xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ex="http://example.com/ex" elementFormDefault="qualified" targetNamespace="http://example.com/ex"><xsd:import namespace="http://www.opengis.net/gml/3.2" schemaLocation="http://schemas.opengis.net/gml/3.2.1/gml.xsd"/>${content}</xsd:schema>`;
const featureType = (name, elements) =>
  `<xsd:complexType name="${name}Type"><xsd:complexContent><xsd:extension base="gml:AbstractFeatureType"><xsd:sequence>${elements}</xsd:sequence></xsd:extension></xsd:complexContent></xsd:complexType><xsd:element name="${name}" type="ex:${name}Type" substitutionGroup="gml:AbstractFeature"/>`;
const element = (name, typeName) =>
  `<xsd:element name="${name}" type="${typeName}" minOccurs="0" nillable="true"/>`;
const ROADS_TYPE = featureType(
  "roads",
  `<xsd:element name="name" type="xsd:string"/>${element("lanes", "xsd:long")}${element("width", "xsd:decimal")}${element("open", "xsd:boolean")}${element("built", "xsd:date")}${element("seen", "xsd:dateTime")}${element("geom", "gml:MultiSurfacePropertyType")}`,
);
const TREES_TYPE = featureType(
  "trees",
  `${element("height", "xsd:double")}${element("geom", "gml:PointPropertyType")}`,
);
export const SCHEMA = schema(ROADS_TYPE);
export const TWO_SCHEMAS = schema(ROADS_TYPE + TREES_TYPE);
/** Types that are written in the elements, as MapServer and ArcGIS Server have them for lengths and lists. */
export const INLINE_SCHEMA = schema(
  featureType(
    "roads",
    '<xsd:element name="surface" minOccurs="0"><xsd:simpleType><xsd:restriction base="xsd:string"><xsd:enumeration value="asphalt"/><xsd:enumeration value="gravel"/></xsd:restriction></xsd:simpleType></xsd:element><xsd:element name="code" minOccurs="0"><xsd:simpleType><xsd:restriction base="xsd:string"><xsd:maxLength value="4"/></xsd:restriction></xsd:simpleType></xsd:element><xsd:element name="geom" type="gml:CurvePropertyType"/>',
  ),
);
/** With no prefix for XML Schema, and another one for GML. */
export const UNPREFIXED_SCHEMA = SCHEMA.replaceAll("xsd:", "")
  .replace("xmlns:xsd=", "xmlns=")
  .replaceAll("gml:", "g:")
  .replace("xmlns:gml=", "xmlns:g=");

// Answers --------------------------------------------------------------------

const collection = (attributes, members) =>
  `${XML}<wfs:FeatureCollection xmlns:wfs="${WFS}" ${NAMESPACES} timeStamp="2026-12-27T10:00:00Z" ${attributes}>${members}</wfs:FeatureCollection>`;
const member = (content) => `<wfs:member>${content}</wfs:member>`;
const URN = "urn:ogc:def:crs:EPSG::4326";
const road = (id, geometry, more = "") =>
  member(`<ex:roads gml:id="roads.${id}">${more}<ex:geom>${geometry}</ex:geom></ex:roads>`);
const POINT = `<gml:Point gml:id="p" srsName="${URN}"><gml:pos>52 5</gml:pos></gml:Point>`;
/** The latitude first, as this name of the system wants it. */
export const POINTS = collection(
  'numberMatched="5" numberReturned="2"',
  road(1, POINT, "<ex:name>A &amp; B</ex:name>") + road(2, POINT, "<ex:name>0012</ex:name>"),
);
const ring = (kind, positions) =>
  `<gml:${kind}><gml:LinearRing><gml:posList>${positions}</gml:posList></gml:LinearRing></gml:${kind}>`;
export const AREA = collection(
  'numberMatched="1" numberReturned="1"',
  road(
    1,
    `<gml:MultiSurface gml:id="m" srsName="${URN}"><gml:surfaceMember><gml:Polygon gml:id="a">${ring("exterior", "50 3 50 7 54 7 50 3")}${ring("interior", "51 5 52 6 51 6 51 5")}</gml:Polygon></gml:surfaceMember></gml:MultiSurface>`,
  ),
);
export const CURVE = collection(
  'numberMatched="1" numberReturned="1"',
  road(
    1,
    `<gml:Curve gml:id="c" srsName="${URN}"><gml:segments><gml:LineStringSegment><gml:posList>50 3 51 4 52 4</gml:posList></gml:LineStringSegment></gml:segments></gml:Curve>`,
  ),
);
const TWO = road(1, "") + road(2, "");
/** What MapServer says when it did not count. */
export const UNKNOWN = collection('numberMatched="unknown" numberReturned="2"', TWO);
/** After the last page, with a link to a next one, as GeoServer gives it. */
export const LAST = collection(
  'numberMatched="4" numberReturned="2" next="https://example.com/wfs?STARTINDEX=4"',
  TWO,
);
/** Before the last page, without a link. */
export const FIRST = collection('numberMatched="4" numberReturned="2"', TWO);
export const HITS = collection('numberMatched="1234" numberReturned="0"', "");

export const VALUES = `${XML}<wfs:ValueCollection xmlns:wfs="${WFS}" ${NAMESPACES} xmlns:ex="http://example.com/ex" numberMatched="2" numberReturned="2" timeStamp="2026-01-02T00:00:00Z"><wfs:member><ex:name>A2</ex:name></wfs:member><wfs:member><ex:name>A4</ex:name></wfs:member></wfs:ValueCollection>`;
export const TRANSACTION_RESPONSE = `${XML}<wfs:TransactionResponse xmlns:wfs="${WFS}" ${NAMESPACES} version="2.0.0"><wfs:TransactionSummary><wfs:totalInserted>2</wfs:totalInserted><wfs:totalUpdated>3</wfs:totalUpdated><wfs:totalReplaced>0</wfs:totalReplaced><wfs:totalDeleted>1</wfs:totalDeleted></wfs:TransactionSummary><wfs:InsertResults><wfs:Feature handle="a"><fes:ResourceId rid="roads.7"/></wfs:Feature><wfs:Feature handle="b"><fes:ResourceId rid="roads.8"/></wfs:Feature></wfs:InsertResults></wfs:TransactionResponse>`;
export const STORED_QUERIES = `${XML}<wfs:ListStoredQueriesResponse xmlns:wfs="${WFS}" ${NAMESPACES}><wfs:StoredQuery id="urn:ogc:def:query:OGC-WFS::GetFeatureById"><wfs:Title>By identifier</wfs:Title><wfs:ReturnFeatureType>ex:roads</wfs:ReturnFeatureType></wfs:StoredQuery><wfs:StoredQuery id="near"><wfs:Title>Near a point</wfs:Title><wfs:ReturnFeatureType>ex:roads</wfs:ReturnFeatureType></wfs:StoredQuery></wfs:ListStoredQueriesResponse>`;
export const STORED_QUERY = `${XML}<wfs:DescribeStoredQueriesResponse xmlns:wfs="${WFS}" ${NAMESPACES} xmlns:xs="http://www.w3.org/2001/XMLSchema"><wfs:StoredQueryDescription id="near"><wfs:Title>Near a point</wfs:Title><wfs:Parameter name="lon" type="xs:double"/><wfs:Parameter name="lat" type="xs:double"/><wfs:QueryExpressionText isPrivate="true" language="urn:ogc:def:queryLanguage:OGC-WFS::WFSQueryExpression" returnFeatureTypes="ex:roads"/></wfs:StoredQueryDescription></wfs:DescribeStoredQueriesResponse>`;

// Errors ---------------------------------------------------------------------

const report = (content, namespace = "http://www.opengis.net/ows/1.1") =>
  `${XML}<ows:ExceptionReport xmlns:ows="${namespace}" version="2.0.0">${content}</ows:ExceptionReport>`;
const exception = (code, text) =>
  `<ows:Exception exceptionCode="${code}" locator="typename"><ows:ExceptionText>${text}</ows:ExceptionText></ows:Exception>`;
export const EXCEPTION = report(exception("InvalidParameterValue", "No type x"));
export const TWO_EXCEPTIONS = report(
  exception("InvalidParameterValue", "No type x") + exception("NoApplicableCode", "Try later"),
);
/** Of OWS 1.0, which WFS 1.1.0 has, and some servers always. */
export const OLD_EXCEPTION = report(
  exception("InvalidParameterValue", "No type x"),
  "http://www.opengis.net/ows",
);
/** Of WFS 1.0.0. */
export const OLDEST_EXCEPTION =
  '<?xml version="1.0"?><ServiceExceptionReport version="1.2.0" xmlns="http://www.opengis.net/ogc"><ServiceException code="InvalidParameterValue" locator="typeName">No type x</ServiceException></ServiceExceptionReport>';
export const HTML =
  "<html><head><title>Sign in</title></head><body><p>Sign in first</p></body></html>";
