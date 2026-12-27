/** Documents in the form that MapServer, GeoServer and ArcGIS give them. Nothing in them is of a real server. */

const NAMESPACES = `xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:ows="http://www.opengis.net/ows/1.1" xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:ex="http://example.com/ex"`;

/** Capabilities with `inside` added at the end of the metadata of the operations. */
export const capabilities = (inside = "", version = "2.0.0"): string => `<?xml version="1.0"?>
<wfs:WFS_Capabilities ${NAMESPACES} version="${version}" updateSequence="7">
  <ows:ServiceIdentification>
    <ows:Title>Example</ows:Title>
    <ows:ServiceType codeSpace="OGC">WFS</ows:ServiceType>
    <ows:ServiceTypeVersion>2.0.0</ows:ServiceTypeVersion>
  </ows:ServiceIdentification>
  <ows:OperationsMetadata>
    <ows:Operation name="GetCapabilities">
      <ows:DCP><ows:HTTP>
        <ows:Get xlink:href="http://example.com/wfs?"/>
        <ows:Post xlink:href="http://example.com/wfs"/>
      </ows:HTTP></ows:DCP>
    </ows:Operation>
    <ows:Operation name="GetFeature">
      <ows:DCP><ows:HTTP>
        <ows:Post xlink:href="http://example.com/post"/>
        <ows:Get xlink:href="http://example.com/get?"/>
        <ows:Get xlink:href="http://example.com/other?"/>
      </ows:HTTP></ows:DCP>
      <ows:Parameter name="outputFormat"><ows:AllowedValues>
        <ows:Value>application/gml+xml; version=3.2</ows:Value>
        <ows:Value>application/json</ows:Value>
      </ows:AllowedValues></ows:Parameter>
    </ows:Operation>
    <ows:Operation name="DescribeFeatureType">
      <ows:DCP><ows:HTTP><ows:Get xlink:href="http://example.com/get?"/></ows:HTTP></ows:DCP>
    </ows:Operation>
    <ows:Operation name="Transaction">
      <ows:DCP><ows:HTTP><ows:Post xlink:href="http://example.com/post"/></ows:HTTP></ows:DCP>
    </ows:Operation>
    <ows:Parameter name="OutputFormat"><ows:AllowedValues>
      <ows:Value>text/xml</ows:Value>
    </ows:AllowedValues></ows:Parameter>
    <ows:Constraint name="ImplementsResultPaging"><ows:NoValues/><ows:DefaultValue>TRUE</ows:DefaultValue></ows:Constraint>
    ${inside}
  </ows:OperationsMetadata>
  <wfs:FeatureTypeList>
    <wfs:FeatureType>
      <wfs:Name>ex:roads</wfs:Name>
      <wfs:Title>Roads</wfs:Title>
      <wfs:DefaultCRS>urn:ogc:def:crs:EPSG::28992</wfs:DefaultCRS>
      <wfs:OtherCRS>urn:ogc:def:crs:EPSG::4326</wfs:OtherCRS>
      <ows:WGS84BoundingBox>
        <ows:LowerCorner>3.2 50.7</ows:LowerCorner>
        <ows:UpperCorner>7.2 53.6</ows:UpperCorner>
      </ows:WGS84BoundingBox>
    </wfs:FeatureType>
  </wfs:FeatureTypeList>
  <fes:Filter_Capabilities>
    <fes:Conformance>
      <fes:Constraint name="ImplementsQuery"><ows:NoValues/><ows:DefaultValue>TRUE</ows:DefaultValue></fes:Constraint>
    </fes:Conformance>
  </fes:Filter_Capabilities>
</wfs:WFS_Capabilities>`;

/** Exceptions of OWS 1.1, which WFS 2.0 has, or with another `namespace` those of OWS 1.0. */
export const exceptions = (
  namespace = "http://www.opengis.net/ows/1.1",
  version = "2.0.0",
): string => `<?xml version="1.0"?>
<ows:ExceptionReport xmlns:ows="${namespace}" version="${version}">
  <ows:Exception exceptionCode="InvalidParameterValue" locator="typename">
    <ows:ExceptionText>There is no type nope.</ows:ExceptionText>
  </ows:Exception>
</ows:ExceptionReport>`;

/** The exceptions of WFS 1.0.0. */
export const OLD_EXCEPTIONS = `<?xml version="1.0" ?>
<ServiceExceptionReport version="1.2.0" xmlns="http://www.opengis.net/ogc">
  <ServiceException code="InvalidParameterValue" locator="typeName">
      There is no type nope.</ServiceException>
  <ServiceException/>
</ServiceExceptionReport>`;

/** An answer to GetFeature, with `attributes` on its root element. */
export const collection = (attributes: string): string => `<?xml version="1.0"?>
<!-- a comment with a <tag> -->
<wfs:FeatureCollection ${NAMESPACES}
  timeStamp="2026-12-27T10:00:00Z" ${attributes}>
  <wfs:member><ex:roads gml:id="roads.1"><ex:name>A &amp; B</ex:name></ex:roads></wfs:member>
</wfs:FeatureCollection>`;

export const STORED_QUERIES = `<wfs:ListStoredQueriesResponse ${NAMESPACES}>
  <wfs:StoredQuery id="urn:ogc:def:query:OGC-WFS::GetFeatureById">
    <wfs:Title xml:lang="en">Get feature by identifier</wfs:Title>
    <wfs:ReturnFeatureType>ex:roads</wfs:ReturnFeatureType>
  </wfs:StoredQuery>
</wfs:ListStoredQueriesResponse>`;

export const STORED_QUERY_DESCRIPTIONS = `<wfs:DescribeStoredQueriesResponse ${NAMESPACES} xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <wfs:StoredQueryDescription id="urn:ogc:def:query:OGC-WFS::GetFeatureById">
    <wfs:Title>Get feature by identifier</wfs:Title>
    <wfs:Parameter name="ID" type="xs:string"/>
    <wfs:QueryExpressionText isPrivate="true" language="urn:ogc:def:queryLanguage:OGC-WFS::WFSQueryExpression" returnFeatureTypes=""/>
  </wfs:StoredQueryDescription>
</wfs:DescribeStoredQueriesResponse>`;
