/** Public servers of different makers, with a feature type that is asked for. */
import type { BoundingBox } from "@wfs-ts/request";

/** A server to check. */
export interface Server {
  readonly name: string;
  readonly url: string;
  /** Not there when only the capabilities are checked. */
  readonly query?: {
    readonly typeName: string;
    /** A box in degrees that has some features, but not all. */
    readonly bbox: BoundingBox;
    /** What to sort by, for a server that needs it to give a page, or that can. */
    readonly sortBy?: readonly string[];
    /** The size of a page, so that all pages are few requests. Not there to skip the paging. */
    readonly pageSize?: number;
  };
}

export const SERVERS: readonly Server[] = [
  {
    name: "MapServer, its demo",
    url: "https://demo.mapserver.org/cgi-bin/wfs",
    query: { typeName: "ms:cities", bbox: [-80, 40, -70, 50] },
  },
  {
    name: "MapServer, PDOK",
    url: "https://service.pdok.nl/cbs/gebiedsindelingen/2024/wfs/v1_0",
    query: {
      typeName: "gebiedsindelingen:arbeidsmarktregio_labelpoint",
      bbox: [4, 52, 5, 53],
      pageSize: 12,
    },
  },
  {
    name: "GeoServer, nowCOAST",
    url: "https://nowcoast.noaa.gov/geoserver/ows",
    query: {
      typeName: "s100:s111_coverage",
      bbox: [-81, 32, -79, 33],
      sortBy: ["tileid"],
      pageSize: 300,
    },
  },
  {
    name: "ArcGIS Server, a sample of Esri",
    url: "https://sampleserver6.arcgisonline.com/arcgis/services/SampleWorldCities/MapServer/WFSServer",
    query: { typeName: "esri:Cities", bbox: [-80, 40, -70, 50], pageSize: 900 },
  },
  { name: "deegree, its demo", url: "https://demo.deegree.org/utah-workspace/services/wfs" },
  { name: "MapServer, GeoMet of Canada", url: "https://geo.weather.gc.ca/geomet" },
];
