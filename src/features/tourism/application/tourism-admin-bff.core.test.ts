import { describe, expect, it, vi } from "vitest";

import { apiSuccess } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";

import {
  tourismGetBff,
  tourismInputs,
  tourismMutationBff,
  tourismSchemas,
} from "./tourism-admin-bff.core";

function mockClient() {
  const call = vi.fn().mockResolvedValue(apiSuccess({ data: [] }));
  return { call, client: { request: call } as unknown as ServerApiClient };
}

describe("tourism admin BFF", () => {
  it("forwards only the documented guide-tour list filters", async () => {
    const { call, client } = mockClient();
    await tourismGetBff(
      "guides/9/tours",
      tourismSchemas.tours,
      client,
      "private-token",
      new Request(
        "https://dashboard.test/api/tourism/guides/9/tours?status=pending_approval&search=historic&ignored=value",
      ),
    );

    expect(call).toHaveBeenCalledWith(
      "/admin/tourism/guides/9/tours",
      expect.objectContaining({
        authorization: "Bearer private-token",
        query: { status: "pending_approval", search: "historic" },
      }),
    );
  });

  it("supports the global tour queue with a scoped guide filter", async () => {
    const { call, client } = mockClient();
    await tourismGetBff("guide-tours", tourismSchemas.tours, client, "private-token", new Request("https://dashboard.test/api/tourism/tours?guide_id=9&status=active&ignored=value"));
    expect(call).toHaveBeenCalledWith("/admin/tourism/guide-tours", expect.objectContaining({ query: { guide_id: "9", status: "active" } }));
  });

  it("validates association price before forwarding", async () => {
    const { call, client } = mockClient();
    const invalid = await tourismMutationBff(
      "guide-tours/12/price",
      "PATCH",
      new Request("https://dashboard.test/api/tourism/tours/12/price", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ association_price: -1 }),
      }),
      tourismSchemas.price,
      tourismInputs.priceSchema,
      client,
      "token",
    );
    expect(invalid.status).toBe(422);
    expect(call).not.toHaveBeenCalled();

    await tourismMutationBff(
      "guide-tours/12/price",
      "PATCH",
      new Request("https://dashboard.test/api/tourism/tours/12/price", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ association_price: 225.5 }),
      }),
      tourismSchemas.price,
      tourismInputs.priceSchema,
      client,
      "token",
    );
    expect(call).toHaveBeenCalledWith(
      "/admin/tourism/guide-tours/12/price",
      expect.objectContaining({ method: "PATCH", body: { association_price: 225.5 } }),
    );
  });

  it("keeps the commission action endpoint distinct from tour approval", async () => {
    const { call, client } = mockClient();
    await tourismMutationBff(
      "commissions/4/approve",
      "POST",
      new Request("https://dashboard.test/api/tourism/commissions/4/approve", { method: "POST" }),
      tourismSchemas.commission,
      undefined,
      client,
      "token",
    );
    expect(call).toHaveBeenCalledWith(
      "/admin/tourism/commissions/4/approve",
      expect.objectContaining({ method: "POST", authorization: "Bearer token" }),
    );
  });

  it("requires a non-blank Arabic rejection reason before forwarding", async () => {
    const { call, client } = mockClient();
    const invalid = await tourismMutationBff(
      "guide-tours/12/reject",
      "POST",
      new Request("https://dashboard.test/api/tourism/tours/12/reject", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason: "   " }) }),
      tourismSchemas.tour,
      tourismInputs.rejectSchema,
      client,
      "token",
    );
    expect(invalid.status).toBe(422);
    expect(invalid.body).toMatchObject({ error: { fieldErrors: { reason: ["سبب رفض الجولة مطلوب."] } } });
    expect(call).not.toHaveBeenCalled();
  });
});
