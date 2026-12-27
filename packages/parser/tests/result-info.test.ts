import { XmlDataError } from "@xmlez/adapter";
import { describe, expect, it, vi } from "vitest";

import { parseResultInfo, ServerExceptionError } from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { collection, exceptions } from "./helpers/documents.js";

const info = (attributes: string) => parseResultInfo(collection(attributes), adapter);

const refused = () => parseResultInfo(exceptions(), adapter);

describe("parseResultInfo", () => {
  it.each(ADAPTERS)("reads the counts and the links, with %s", (_, each) => {
    const attributes = `numberMatched="12" numberReturned='1' next="http://example.com/?a=1&amp;b=>" previous="p"`;
    expect(parseResultInfo(collection(attributes), each)).toEqual({
      timeStamp: "2026-12-27T10:00:00Z",
      matched: 12,
      returned: 1,
      next: "http://example.com/?a=1&b=>",
      previous: "p",
    });
  });

  it("leaves out a count that the server does not know", () => {
    expect(info(`numberMatched="unknown" numberReturned="0"`)).toEqual({
      timeStamp: "2026-12-27T10:00:00Z",
      returned: 0,
    });
    expect(info(`numberMatched="" numberReturned="-1"`)).toEqual({
      timeStamp: "2026-12-27T10:00:00Z",
    });
  });

  it("does not parse the features", () => {
    const parse = vi.fn(adapter.parse);
    parseResultInfo(collection(`numberReturned="1"`), { ...adapter, parse });
    expect(parse).toHaveBeenCalledTimes(1);
    expect(parse.mock.calls[0]?.[0]).not.toContain("roads");
  });

  it("reads an answer without features, and one with a document type", () => {
    const xml = `<!DOCTYPE a [<!ENTITY b "<c>">]><FeatureCollection xmlns="http://www.opengis.net/wfs/2.0" numberMatched="3" numberReturned="0"/>`;
    expect(parseResultInfo(xml, adapter)).toEqual({ matched: 3, returned: 0 });
  });

  it("throws what the server says in an exception", () => {
    expect(refused).toThrow(ServerExceptionError);
    expect(refused).toThrow("There is no type nope.");
  });

  it.each([
    ["a feature alone, as GetFeatureById gives it", `<ex:roads xmlns:ex="http://example.com/ex"/>`],
    ["features of WFS 1.1.0", `<FeatureCollection xmlns="http://www.opengis.net/wfs"/>`],
    ["no XML", `{"type":"FeatureCollection"}`],
    ["XML that ends too early", `<FeatureCollection numberMatched="3`],
  ])("rejects %s", (_, xml) => {
    expect(() => parseResultInfo(xml, adapter)).toThrow(XmlDataError);
  });
});
