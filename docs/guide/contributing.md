# Contributing

wfs-ts is an npm workspaces monorepo: every package is in `packages/*`, and this site is in `docs/`.
The conventions are in [AGENTS.md](https://github.com/jjwtay/wfs-ts/blob/main/AGENTS.md). In short:
tests come first, types are strict, `oxlint` has no warnings, and `oxfmt` formats.

## Commands

You need Node.js 24.

```sh
npm install
npm test                    # behavior and types
npm run check               # generated code, formatting, lint, types, tests, build and this site
npm run check:live          # asks public servers
npm run check:transactions  # changes the features of a GeoServer of its own, in Docker
npm run docs:dev            # this site, on your computer
```

Never try changes on a public server.

## Generated code

`npm run generate` writes everything in `packages/*/src/generated/` from the schemas of the OGC, and
it is committed. Do not edit it. The copies in `schemas/` stay as published.

## Releases

[Changesets](https://github.com/changesets/changesets) manages the versions. Describe a change that
users will notice with `npm run changeset`, and commit the file that it makes.
