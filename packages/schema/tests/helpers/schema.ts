/** A schema document with `content`, whose names are of `http://example.com/ex`. */
export const schemaOf = (content: string, attributes = ""): string =>
  `<?xml version="1.0"?><xsd:schema xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ex="http://example.com/ex" targetNamespace="http://example.com/ex" elementFormDefault="qualified" ${attributes}>${content}</xsd:schema>`;

/** The feature type `road`, with `particles` in its sequence, and `others` beside it. */
export const roadWith = (particles: string, others = ""): string =>
  schemaOf(`<xsd:element name="road" type="ex:roadType" substitutionGroup="gml:AbstractFeature"/>
    <xsd:complexType name="roadType"><xsd:complexContent><xsd:extension base="gml:AbstractFeatureType">
      <xsd:sequence>${particles}</xsd:sequence>
    </xsd:extension></xsd:complexContent></xsd:complexType>${others}`);
