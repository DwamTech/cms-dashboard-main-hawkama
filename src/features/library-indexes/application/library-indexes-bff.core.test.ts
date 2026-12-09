import { describe, expect, it, vi } from "vitest";

import { apiSuccess } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  deleteLibraryIndexSubmissionBff,
  reviewLibraryIndexSubmissionBff,
  saveGoldenVisitWordBff,
} from "./library-indexes-bff.core";

const item = {
  id: 4,
  type: "golden_visit" as const,
  name: "زائر",
  title: null,
  visit_date: "2026-08-09",
  status: "approved" as const,
  image_url: "/storage/example.webp",
  visitor_comment: "تعليق الزائر",
  reviewed_at: "2026-08-09T12:00:00Z",
  reviewer: { id: 1, name: "المدير" },
  rejection_reason: null,
  created_at: "2026-08-09T10:00:00Z",
};

function mockClient() {
  const call = vi.fn().mockResolvedValue(apiSuccess(item));
  return { call, client: { request: call } as unknown as ServerApiClient };
}

function request(body: object = {}) {
  return new Request("https://dashboard.test/api/library-indexes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("library indexes review BFF", () => {
  it("forwards multipart words with authorization and resolves word images", async () => {
    const { call, client } = mockClient();
    call.mockResolvedValue(
      apiSuccess({
        ...item,
        image_url: null,
        word_image_url: "/storage/word.png",
      }),
    );
    const body = new FormData();
    body.set("name", "زائر");
    body.set(
      "word_image",
      new File(["image data"], "word.png", { type: "image/png" }),
    );
    const result = await saveGoldenVisitWordBff(
      new Request("https://dashboard.test", { method: "POST", body }),
      client,
      "private-token",
      "https://back.example.test/api",
    );
    expect(result.status).toBe(201);
    expect(result.body).toMatchObject({
      success: true,
      data: {
        image_url: null,
        word_image_url: "https://back.example.test/storage/word.png",
      },
    });
    expect(call).toHaveBeenCalledWith(
      "/admin/library-indexes/submissions/golden_visit",
      expect.objectContaining({
        authorization: "Bearer private-token",
        body: expect.any(FormData),
      }),
    );
    expect(call.mock.calls[0]?.[1].body.get("word_image").name).toBe(
      "word.png",
    );
  });

  it("does not forward word writes without a session or with an invalid id", async () => {
    const { call, client } = mockClient();
    expect((await saveGoldenVisitWordBff(request(), client)).status).toBe(401);
    expect(
      (
        await saveGoldenVisitWordBff(
          request(),
          client,
          "private-token",
          undefined,
          "../4",
        )
      ).status,
    ).toBe(404);
    expect(call).not.toHaveBeenCalled();
  });
  it("forwards approve to its exact typed workflow endpoint", async () => {
    const { call, client } = mockClient();
    const result = await reviewLibraryIndexSubmissionBff(
      "golden_visit",
      "4",
      "approve",
      request(),
      client,
      "private-token",
      "https://back.example.test/api",
    );
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      success: true,
      data: {
        image_url: "https://back.example.test/storage/example.webp",
      },
    });
    expect(call).toHaveBeenCalledWith(
      "/admin/library-indexes/submissions/golden_visit/4/approve",
      expect.objectContaining({
        method: "POST",
        authorization: "Bearer private-token",
        body: {},
      }),
    );
  });

  it("validates and forwards the rejection reason", async () => {
    const { call, client } = mockClient();
    await reviewLibraryIndexSubmissionBff(
      "guest",
      "8",
      "reject",
      request({ rejection_reason: "البيانات غير مكتملة" }),
      client,
      "private-token",
    );
    expect(call).toHaveBeenCalledWith(
      "/admin/library-indexes/submissions/guest/8/reject",
      expect.objectContaining({
        body: { rejection_reason: "البيانات غير مكتملة" },
      }),
    );
  });

  it("forwards a deletion to the typed submission endpoint", async () => {
    const { call, client } = mockClient();
    await deleteLibraryIndexSubmissionBff(
      "guest",
      "8",
      client,
      "private-token",
    );
    expect(call).toHaveBeenCalledWith(
      "/admin/library-indexes/submissions/guest/8",
      expect.objectContaining({
        method: "DELETE",
        authorization: "Bearer private-token",
      }),
    );
  });

  it("rejects missing sessions, unsafe paths and short reasons locally", async () => {
    const { call, client } = mockClient();
    expect(
      (
        await reviewLibraryIndexSubmissionBff(
          "guest",
          "8",
          "approve",
          request(),
          client,
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await reviewLibraryIndexSubmissionBff(
          "unknown",
          "8",
          "approve",
          request(),
          client,
          "token",
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await reviewLibraryIndexSubmissionBff(
          "guest",
          "../8",
          "approve",
          request(),
          client,
          "token",
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await reviewLibraryIndexSubmissionBff(
          "guest",
          "8",
          "reject",
          request({ rejection_reason: "لا" }),
          client,
          "token",
        )
      ).status,
    ).toBe(422);
    expect(call).not.toHaveBeenCalled();
  });
});
