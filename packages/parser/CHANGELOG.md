# @wfs-ts/parser

## 0.1.2

### Patch Changes

- 485c696: Keep what can be read when a document lacks something that WFS requires. A provider without a `ServiceContact` keeps its name, filters without a `Conformance` keep their operators, an exception without an `exceptionCode` keeps its text, and a transaction without a `TransactionSummary` keeps the identifiers of new features. What is missing is filled in, empty or as `NoApplicableCode`, and `onReport` gets `defaultUsed` for it in place of `invalid` for all that was lost. The README of `@wfs-ts/parser` lists the 13 cases. With `errors: "throw"` such a document still throws. In `@wfs-ts/wfs20`, only comments change.
- Updated dependencies [485c696]
  - @wfs-ts/wfs20@0.1.2

## 0.1.1

### Patch Changes

- 22eea54: Count elements by name in the paths of reports and errors, also where elements of different names are mixed. The second `Range` in `AllowedValues` is now `Range[1]`, and was `Range[2]` when a `Value` came before it. What is read and written stays the same.
- @wfs-ts/wfs20@0.1.1

## 0.1.0

### Minor Changes

- e31af44: First release: types for WFS 2.0, a parser for its documents, the URLs of its requests, filters from plain functions and GeoJSON, the fields of feature types, and changes to features.

### Patch Changes

- Updated dependencies [e31af44]
  - @wfs-ts/wfs20@0.1.0
