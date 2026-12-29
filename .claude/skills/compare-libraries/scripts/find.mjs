/** Finds packages for WFS and its filters on npm, and marks those that `libraries.json` does not have. */
import { readFileSync } from "node:fs";
import process from "node:process";
import { setTimeout } from "node:timers/promises";

const QUERIES = [
  "wfs",
  "wfs client",
  "wfs capabilities",
  "wfs parser",
  "wfs typescript",
  "wfs transaction",
  "wfs-t",
  "wfs getfeature",
  "wfs 2.0",
  "web feature service",
  "ogc filter",
  "ogc filter encoding",
  "fes filter xml",
  "describefeaturetype",
  "ogc client",
  "ogc schemas",
  "keywords:wfs",
  "keywords:wfs-t",
  "keywords:ogc",
];
const WFS =
  /\bwfs|web ?feature ?service|describe-?feature-?type|filter ?encoding|ogc.?(?:client|schemas|parser|filter)/i;

const { compared, leftOut } = JSON.parse(
  readFileSync(new URL("../libraries.json", import.meta.url), "utf8"),
);

const found = new Map();
await Promise.all(
  QUERIES.map(async (query) => {
    const url = `https://registry.npmjs.org/-/v1/search?size=60&text=${encodeURIComponent(query)}`;
    let response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    // npm allows so many searches at once.
    for (const wait of [5000, 15_000]) {
      if (response.status === 429) {
        await setTimeout(wait);
        response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      }
    }
    if (!response.ok) {
      console.log(`SEARCH FAILED for "${query}": ${response.status}`);
      process.exitCode = 1;
      return;
    }
    for (const entry of (await response.json()).objects) {
      found.set(entry.package.name, entry);
    }
  }),
);

function statusOf(name) {
  if (name.startsWith("@wfs-ts/")) {
    return "ours";
  }
  if (name in compared) {
    return "compared";
  }
  return name in leftOut ? "left out" : "unlisted";
}

const relevant = [...found.values()]
  .filter(({ package: { name, description = "", keywords = [] } }) => {
    const text = [name, description, ...keywords].join(" ");
    return name in compared || WFS.test(text);
  })
  .toSorted((a, b) => (b.downloads?.monthly ?? 0) - (a.downloads?.monthly ?? 0));
for (const { package: entry, downloads } of relevant) {
  const { name, version, date = "", description = "" } = entry;
  const monthly = String(downloads?.monthly ?? "?").padStart(9);
  console.log(
    `${statusOf(name).padEnd(9)} ${monthly}/month  ${name} ${version} ${date.slice(0, 10)}  ${description.slice(0, 90)}`,
  );
}
