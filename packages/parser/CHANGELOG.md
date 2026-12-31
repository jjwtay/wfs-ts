# @wfs-ts/parser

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
