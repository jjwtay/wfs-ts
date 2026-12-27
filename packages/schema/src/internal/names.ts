export const XSD = "http://www.w3.org/2001/XMLSchema";

/** A name with its namespace. */
export interface Name {
  readonly namespace: string | undefined;
  readonly local: string;
}

/** `name` as `{namespace}name`. */
export const clark = ({ namespace, local }: Name): string =>
  namespace === undefined ? local : `{${namespace}}${local}`;

/** Whether `namespace` is that of GML, of any version. */
export const isGml = (namespace: string | undefined): boolean =>
  namespace !== undefined && /^http:\/\/www\.opengis\.net\/gml(?:\/3\.\d+)?$/.test(namespace);
