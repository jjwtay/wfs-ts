import type { TransactionResponse } from "@wfs-ts/wfs20";
import { describe, expect, expectTypeOf, it } from "vitest";

import { parseTransactionResponse, ServerExceptionError } from "../src/index.js";
import { ADAPTERS, adapter } from "./helpers/adapters.js";
import { exceptions } from "./helpers/documents.js";

const RESPONSE = `<wfs:TransactionResponse version="2.0.0" xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:fes="http://www.opengis.net/fes/2.0">
  <wfs:TransactionSummary><wfs:totalInserted>1</wfs:totalInserted><wfs:totalDeleted>2</wfs:totalDeleted></wfs:TransactionSummary>
  <wfs:InsertResults><wfs:Feature handle="new"><fes:ResourceId rid="roads.7"/></wfs:Feature></wfs:InsertResults>
</wfs:TransactionResponse>`;

describe("parseTransactionResponse", () => {
  it.each(ADAPTERS)("reads what was changed, with %s", (_, each) => {
    const response = parseTransactionResponse(RESPONSE, each);
    expectTypeOf(response).toEqualTypeOf<TransactionResponse>();
    expect(response).toMatchObject({
      TransactionSummary: { totalInserted: 1, totalDeleted: 2 },
      InsertResults: { Feature: [{ handle: "new", ResourceId: [{ rid: "roads.7" }] }] },
    });
  });

  it("throws what the server says when it refuses", () => {
    expect(() => parseTransactionResponse(exceptions(), adapter)).toThrow(ServerExceptionError);
  });
});
