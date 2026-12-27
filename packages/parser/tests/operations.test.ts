import { describe, expect, it } from "vitest";

import { findOperation, parseCapabilities } from "../src/index.js";
import { adapter } from "./helpers/adapters.js";
import { capabilities } from "./helpers/documents.js";

const document = parseCapabilities(capabilities(), adapter);

describe("findOperation", () => {
  it("gives the first URL for GET and for POST, and the formats", () => {
    expect(findOperation(document, "GetFeature")).toEqual({
      getUrl: "http://example.com/get?",
      postUrl: "http://example.com/post",
      formats: ["application/gml+xml; version=3.2", "application/json"],
    });
  });

  it("takes the formats of all operations when one has none of its own", () => {
    expect(findOperation(document, "DescribeFeatureType")).toEqual({
      getUrl: "http://example.com/get?",
      formats: ["text/xml"],
    });
  });

  it("gives an operation that only takes POST", () => {
    expect(findOperation(document, "Transaction")).toEqual({
      postUrl: "http://example.com/post",
      formats: ["text/xml"],
    });
  });

  it("gives nothing for an operation that the server does not have", () => {
    expect(findOperation(document, "LockFeature")).toBeUndefined();
    const { OperationsMetadata: _, ...without } = document;
    expect(findOperation(without, "GetFeature")).toBeUndefined();
  });
});
