/** Public servers of different makers, with a feature type that is asked for. */
import type { BoundingBox } from "@wfs-ts/request";

/** Properties that nearly every feature has, and values that some of them have. */
export interface Fields {
  readonly geometry: string;
  readonly text: readonly [name: string, value: string];
  readonly number: readonly [name: string, value: number];
  readonly time?: string;
  /** A box that has whole features in it, when `bbox` has none. */
  readonly around?: BoundingBox;
  /** What the server lists and then refuses. */
  readonly refused?: readonly string[];
  /** What the server takes, and then gives the wrong features for. */
  readonly wrong?: readonly string[];
}

/** A server to check. */
export interface Server {
  readonly name: string;
  readonly url: string;
  /** Whether it has so many types that it does not describe all of them in time. */
  readonly manyTypes?: boolean;
  /** Not there when only the capabilities are checked. */
  readonly query?: {
    readonly typeName: string;
    /** A box in degrees that has some features, but not all. */
    readonly bbox: BoundingBox;
    /** What to sort by, for a server that needs it to give a page, or that can. */
    readonly sortBy?: readonly string[];
    /** Whether a firewall in front of the server blocks filters in a URL. */
    readonly onlyPost?: boolean;
    /** What to compare in filters. */
    readonly fields: Fields;
    /** The size of a page, so that all pages are few requests. Not there to skip the paging. */
    readonly pageSize?: number;
  };
}

export const SERVERS: readonly Server[] = [
  {
    name: "MapServer, its demo",
    url: "https://demo.mapserver.org/cgi-bin/wfs",
    query: {
      typeName: "ms:cities",
      bbox: [-80, 40, -70, 50],
      fields: { geometry: "geom", text: ["NAME", "New York"], number: ["POPULATION", 100000] },
    },
  },
  {
    name: "MapServer, PDOK",
    url: "https://service.pdok.nl/cbs/gebiedsindelingen/2024/wfs/v1_0",
    query: {
      typeName: "gebiedsindelingen:arbeidsmarktregio_labelpoint",
      bbox: [4, 52, 5, 53],
      fields: { geometry: "geom", text: ["statcode", "AM01"], number: ["id", 10] },
      pageSize: 12,
    },
  },
  {
    name: "GeoServer, nowCOAST",
    url: "https://nowcoast.noaa.gov/geoserver/ows",
    query: {
      typeName: "s100:s111_coverage",
      onlyPost: true,
      bbox: [-81, 32, -79, 33],
      fields: {
        geometry: "wkb_geometry",
        text: ["tileid", "US4NY1AQ"],
        number: ["usage_band", 4],
        time: "published_at",
        around: [-85, 28, -75, 36],
        // It cannot compare a column of timestamps with a gml:TimeInstant; "a Date" is checked instead.
        refused: ["PropertyIsNil", "After", "Before", "TEquals", "BegunBy", "EndedBy"],
      },
      sortBy: ["tileid"],
      pageSize: 300,
    },
  },
  {
    name: "ArcGIS Server, a sample of Esri",
    url: "https://sampleserver6.arcgisonline.com/arcgis/services/SampleWorldCities/MapServer/WFSServer",
    query: {
      typeName: "esri:Cities",
      bbox: [-80, 40, -70, 50],
      fields: {
        geometry: "Shape",
        text: ["CITY_NAME", "Cuiaba"],
        number: ["POP", 1000000],
        refused: ["DWithin", "Beyond"],
        // It finds nothing, whatever the geometry.
        wrong: ["Disjoint"],
      },
      pageSize: 900,
    },
  },
  { name: "deegree, its demo", url: "https://demo.deegree.org/utah-workspace/services/wfs" },
  {
    name: "MapServer, GeoMet of Canada",
    url: "https://geo.weather.gc.ca/geomet",
    manyTypes: true,
  },
];
