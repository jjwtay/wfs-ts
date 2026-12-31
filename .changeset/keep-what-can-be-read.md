---
"@wfs-ts/parser": patch
"@wfs-ts/wfs20": patch
---

Keep what can be read when a document lacks something that WFS requires. A provider without a `ServiceContact` keeps its name, filters without a `Conformance` keep their operators, an exception without an `exceptionCode` keeps its text, and a transaction without a `TransactionSummary` keeps the identifiers of new features. What is missing is filled in, empty or as `NoApplicableCode`, and `onReport` gets `defaultUsed` for it in place of `invalid` for all that was lost. The README of `@wfs-ts/parser` lists the 13 cases. With `errors: "throw"` such a document still throws. In `@wfs-ts/wfs20`, only comments change.
