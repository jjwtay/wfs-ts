/** A GeoServer of our own in a container, with empty layers to change. */
import { execFile } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { promisify } from "node:util";

const IMAGE = "docker.osgeo.org/geoserver:3.0.3";
const START_MS = 120_000;
/** The account that GeoServer has at the start. Only this computer can reach the container. */
const LOGIN = `Basic ${Buffer.from("admin:geoserver").toString("base64")}`;

export const NAMESPACE = "http://example.com/ex";
const WORKSPACE = "ex";

const run = promisify(execFile);

async function docker(...args: readonly string[]): Promise<string> {
  return (await run("docker", args)).stdout.trim();
}

export interface GeoServer {
  /** The address of its WFS. */
  readonly url: string;
  readonly get: (url: string) => Promise<string>;
  readonly post: (body: string) => Promise<string>;
}

const attribute = (name: string, binding: string, rest: object = {}) => ({
  name,
  binding,
  minOccurs: 0,
  maxOccurs: 1,
  nillable: true,
  ...rest,
});

const layer = (name: string, geometry: string, srs = "EPSG:4326") => ({
  featureType: {
    name,
    nativeName: name,
    srs,
    attributes: {
      attribute: [
        attribute("name", "java.lang.String"),
        attribute("description", "java.lang.String"),
        attribute("title", "java.lang.String"),
        attribute("lanes", "java.lang.Integer"),
        attribute("width", "java.lang.Double"),
        attribute("closed", "java.lang.Boolean"),
        attribute("built", "java.sql.Date"),
        attribute("changed", "java.sql.Timestamp"),
        attribute("geom", `org.locationtech.jts.geom.${geometry}`),
      ],
    },
  },
});

const LAYERS = [
  layer("places", "Point"),
  layer("roads", "LineString"),
  layer("areas", "MultiPolygon"),
  layer("local", "Point", "EPSG:28992"),
];

async function send(url: string, method: string, body?: object): Promise<string> {
  const response = await fetch(url, {
    method,
    headers: { authorization: LOGIN, "content-type": "application/json" },
    signal: AbortSignal.timeout(30_000),
    ...(body && { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${method} ${url}: ${response.status} ${text.slice(0, 500)}`);
  }
  return text;
}

async function untilReady(url: string): Promise<void> {
  const end = Date.now() + START_MS;
  for (;;) {
    try {
      await send(url, "GET");
      return;
    } catch (error) {
      if (Date.now() > end) {
        throw new Error("GeoServer does not start", { cause: error });
      }
    }
    await wait(1000);
  }
}

async function addLayers(rest: string): Promise<void> {
  await send(`${rest}/namespaces`, "POST", { namespace: { prefix: WORKSPACE, uri: NAMESPACE } });
  const entry = [
    { "@key": "dbtype", $: "geopkg" },
    { "@key": "database", $: "file:data/ex.gpkg" },
    { "@key": "read_only", $: "false" },
    { "@key": "namespace", $: NAMESPACE },
  ];
  const stores = `${rest}/workspaces/${WORKSPACE}/datastores`;
  await send(stores, "POST", { dataStore: { name: "ex", connectionParameters: { entry } } });
  for (const each of LAYERS) {
    await send(`${stores}/ex/featuretypes`, "POST", each);
  }
}

/** Asks for `url`. The status is not looked at: an exception says more, and the parsers throw it. */
async function textOf(url: string, options: RequestInit = {}): Promise<string> {
  return (await fetch(url, { ...options, signal: AbortSignal.timeout(30_000) })).text();
}

/** Starts a container, runs `use` with it, and removes the container again, also after an error. */
export async function withGeoServer(use: (server: GeoServer) => Promise<void>): Promise<void> {
  // Without a volume, so that nothing stays.
  const id = await docker("run", "--rm", "-d", "-m", "3g", "-p", "127.0.0.1::8080", IMAGE);
  try {
    const address = `http://${await docker("port", id, "8080/tcp")}/geoserver`;
    await untilReady(`${address}/rest/about/version.json`);
    await addLayers(`${address}/rest`);
    const url = `${address}/${WORKSPACE}/wfs`;
    await use({
      url,
      get: (each) => textOf(each),
      post: (body) =>
        textOf(url, {
          method: "POST",
          headers: { authorization: LOGIN, "content-type": "text/xml" },
          body,
        }),
    });
  } finally {
    await docker("stop", "-t", "2", id);
  }
}
