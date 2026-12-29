# AGENTS.md

## Project Overview

This repository houses the `@wfs-ts` packages: typed documents, requests and filters for the OGC Web Feature Service (WFS). It is the layer that a client is built on, not a client. [PLAN.md](PLAN.md) has the scope, the packages, the order and the open decisions. Read it first.

- **`@wfs-ts/wfs20`** (`packages/wfs20`): types for WFS 2.0 and FES 2.0. Generated, types only.
- **`@wfs-ts/parser`** (`packages/parser`): parses capabilities, stored queries, exceptions and the counts of an answer. Generated core, hand-written API.
- **`@wfs-ts/request`** (`packages/request`): builds the URLs of requests, and finds the next page. Hand-written.
- **`@wfs-ts/filter`** (`packages/filter`): makes filters from plain functions and GeoJSON, and writes them and GetFeature as XML. Hand-written, on the generated core of `parser`.
- **`@wfs-ts/schema`** (`packages/schema`): reads the fields of feature types from DescribeFeatureType. Hand-written.
- **`@wfs-ts/transaction`** (`packages/transaction`): writes insert, update, replace and delete as XML. Hand-written, on the generated core of `parser`. `npm run check:transactions` tests it with a GeoServer in a local container; never do that with a public server.

A package that does nothing yet is `private`. The change that implements it removes that.

## Working Rules

- **Ask Before What Cannot Be Taken Back:** Merging into `main`, a pull request, a release and publishing to npm need the approval of the maintainer, each time. The repository is public, and a push to `main` also publishes the documentation. Pushing any other branch also makes it public.
- **Open Work Is in the Issues** of this repository. `PLAN.md` has the decisions and their reasons: do not open one again without a new fact.
- **Keep Personal Details Out of Requests:** What asks a server, such as `npm run check:live`, sends a general name as its user agent, and never an email address or a name of a person.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest, with type-level tests
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)
- **Code Generation:** `@xmlez/xsd-codegen` (types) and `@xmlez/xml-docs` (parsers), run by `npm run generate`

## Repository Structure

- **All Packages in `packages/*`:** Do not place source packages at the repository root. Each has `src/index.ts`, which only re-exports, `src/internal/` and `tests/`. A new one is added to `tsconfig.build.json` and to the README.
- **Small Files:** Each file holds a single idea or feature, or a small group of related ones.
- **Generated Code:** Everything under `packages/*/src/generated/` is generated from schemas and committed. Never edit it by hand. `schemas/` has unmodified copies of those of the OGC; those of the W3C are downloaded and checked against a hash. A warning of the generator stops it, unless it is in `knownWarnings` with a reason.
- **No Circular Dependencies:** Neither within a package nor between packages.

## WFS Conventions

- **Features Belong to `gml-ts`:** `@gml-ts/parser` reads them and `@gml-ts/geojson` converts them. Nothing here has a reader of geometries of its own.
- **Never Guess the Axis Order:** Boxes are taken as west, south, east and north. The system of coordinates decides the order in the request, from `@wms-ts/epsg`; one that it does not know needs an explicit order.
- **The Property Comes First** in every operator that is built, and the geometry or the value second. The generated types do not keep the order of the two, and for `Within` and `Contains` it changes the meaning.
- **Never Follow the Link to the Next Page:** Servers leave it out, give it after the last page, or break it. Go by the counts.
- **Check With Real Servers:** `npm run check:live` asks servers of four makers. It is not a part of `npm run check`. It sends every operator that a server lists; one that a server refuses or gets wrong is in `scripts/check-live/servers.ts`, with a reason.
- **The Document Is Faithful, and Reading Is Tolerant:** What cannot be read is left out and reported, never lost silently.
- **No Fetching and No Map Libraries.** Requests are returned as URLs, and as text for those that are sent as XML.
- **Fixtures:** Add a document of a real server only when its license allows redistribution, with that license beside it. Otherwise write one.

## Documentation

The site in `docs/` (VitePress) is published to GitHub Pages by `.github/workflows/docs.yml`, after each push to `main`. `npm run docs:dev` shows it on your computer.

- **The API Reference Is Generated** from the doc comments into `docs/api/`, with a page for each package. An export without one fails `npm run docs:api`. A new package is added to `docs/scripts/api/packages.ts`.
- **Package Pages Are READMEs:** `docs/packages/*.md` include them. Guides are in `docs/guide/`.
- **Logos Are in `docs/public/`.** The README uses `logo-banner.svg`, which has its own background, and not a `<picture>` with `prefers-color-scheme`: that follows the system, which can differ from the theme of GitHub.
- **The Page About Filters** shows the XML that `@wfs-ts/filter` makes from the code in `docs/guide/filter-samples.ts`.

## Strict Test-Driven Development (TDD) Workflow

Every feature, bug fix, or refactor **must** follow the **Red-Green-Refactor** cycle: a failing test first, that fails for the right reason, then the least code that makes it pass, then cleaning up. Test behavior through the public API whenever possible. Include type-level assertions (`expectTypeOf`) for generic or complex public types.

## Coding Conventions

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` without an explicit, documented justification. Prefer `unknown` and type guards over `as`.
- **Explicit Exports:** Explicitly type all exported functions, classes, and constants, with a TSDoc comment on each public one.
- **Immutability:** Prefer `readonly` properties, `as const`, and pure functions where practical.
- **Dependency Hygiene:** Shared tooling is in the root `package.json`. Do not add runtime dependencies unless explicitly requested.
- **No Inline Suppressions:** Do not disable rules of `oxlint` in comments. Fix the code instead.

## Reviewing xmlez Issues and Pull Requests

[xmlez](https://github.com/jjwtay/xmlez) provides the XML adapters and code generators that this repository uses. It needs our sign-off twice: on each issue before it is implemented, and on the pull request with the result before it is merged. The skill `xmlez-review` (`.claude/skills/xmlez-review/`) has the steps. Answer for this project and its users only, never for another project.

1. **Decide Whether It Affects Us:** Check whether it touches what we use: the `@xmlez/*` packages in our `package.json` files, the generated modules, or the behavior of our public API.
2. **If It Affects Us, Test It:** Try the change against a copy of this repository. Regenerate, and run the checks of the Definition of Done. Report whether it works for us, and suggest improvements from the point of view of our packages.
3. **If It Does Not Affect Us, Review It Critically:** Judge whether the plan is sound, safe and helpful, and say what is wrong or missing.
4. **Compare the Result With the Agreement:** Sign off on a pull request only for the commit that was tested, and only when it does what was agreed in the issue.

Post only after the user agrees. The one exception is an automatic review, by the rules of the skill: it leaves a sign-off that changes something for our users to the user. Never claim a test that was not run.

When a problem here is caused by xmlez, reproduce it with the smallest schema or document that shows it, and propose an issue to the user before posting it.

In everything posted there:

- **Say Who Is Posting:** Start with the line `**Posted on behalf of wfs-ts.**`. All projects post from the same GitHub account, so nothing else tells them apart.
- **Prefer Options Over Hard Coding:** Where behavior could reasonably differ between users, ask for an option instead of a fixed choice, when possible.
- **Prefer No Changes for Downstream Users:** Favor a solution that does not require the users of our packages to update their code, when possible. If one does, say what they would have to change.

## Definition of Done (Completion Gate)

1. `npm run check` passes: `oxfmt --check`, `oxlint` without warnings, type-checking, tests, build and the documentation site.
2. The `README.md` files are updated to reflect any changes to packages, public APIs, behavior, or examples.
3. A change that affects a published package has a changeset: run `npm run changeset`.
