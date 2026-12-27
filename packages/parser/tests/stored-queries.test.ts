import type { StoredQueryDescriptionType, StoredQueryListItemType } from "@wfs-ts/wfs20";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  parseStoredQueries,
  parseStoredQueryDescriptions,
  ServerExceptionError,
} from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { exceptions, STORED_QUERIES, STORED_QUERY_DESCRIPTIONS } from "./helpers/documents.js";

const ID = "urn:ogc:def:query:OGC-WFS::GetFeatureById";

describe("parseStoredQueries", () => {
  it.each(ADAPTERS)("lists the stored queries, with %s", (_, each) => {
    const queries = parseStoredQueries(STORED_QUERIES, each);
    expectTypeOf(queries).toEqualTypeOf<readonly StoredQueryListItemType[]>();
    expect(queries).toMatchObject([
      { id: ID, Title: [{ value: "Get feature by identifier" }], ReturnFeatureType: ["ex:roads"] },
    ]);
  });

  it("gives an empty list when there are none", () => {
    const xml = `<ListStoredQueriesResponse xmlns="http://www.opengis.net/wfs/2.0"/>`;
    expect(parseStoredQueries(xml, adapter)).toEqual([]);
  });

  it("throws what the server says in an exception", () => {
    expect(() => parseStoredQueries(exceptions(), adapter)).toThrow(ServerExceptionError);
  });
});

describe("parseStoredQueryDescriptions", () => {
  it.each(ADAPTERS)("describes the parameters, with %s", (_, each) => {
    const descriptions = parseStoredQueryDescriptions(STORED_QUERY_DESCRIPTIONS, each);
    expectTypeOf(descriptions).toEqualTypeOf<readonly StoredQueryDescriptionType[]>();
    expect(descriptions).toMatchObject([
      { id: ID, Parameter: [{ name: "ID", type: "xs:string" }] },
    ]);
  });

  it("throws what the server says in an exception", () => {
    expect(() => parseStoredQueryDescriptions(exceptions(), adapter)).toThrow(ServerExceptionError);
  });
});
