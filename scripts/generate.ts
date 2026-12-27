/**
 * Generates the types of the documents of WFS from their schemas, and their parser from those types.
 *
 * Run `npm run generate` after changing a schema or updating `@xmlez/*`. With `--check`
 * (`npm run generate:check`) nothing is written, and the exit code is 1 when a generated module
 * is out of date. Names of targets, such as `wfs20`, limit it to those.
 */
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { emit } from "./generate/output.ts";
import { generateParserModule } from "./generate/parser-module.ts";
import { selectTargets } from "./generate/targets.ts";
import { generateTypesModule } from "./generate/types-module.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const [check, names] = [
  process.argv.includes("--check"),
  process.argv.slice(2).filter((argument) => !argument.startsWith("--")),
];

const stale: string[] = [];

async function update(file: string, code: string): Promise<boolean> {
  const current = await emit(path.join(root, file), code, check);
  if (!current) {
    stale.push(file);
  }
  console.log(`${current ? "Up to date" : check ? "Out of date" : "Wrote"}: ${file}`);
  return current;
}

for (const target of selectTargets(names)) {
  const typesCurrent = await update(target.types, await generateTypesModule(target, root));
  // The parser is generated from the types on disk, which `--check` leaves out of date.
  if (typesCurrent || !check) {
    await update(target.parser, generateParserModule(target, root));
  }
}

if (check && stale.length > 0) {
  console.error("Run `npm run generate` to update the generated modules.");
  process.exitCode = 1;
}
