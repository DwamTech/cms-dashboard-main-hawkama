import { describe, expect, it, vi } from "vitest";

import { apiFailure, apiSuccess } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  createSubjectIndex,
  createSubjectIndexItem,
  getSubjectIndex,
  listSubjectIndexes,
  updateSubjectIndex,
  updateSubjectIndexItem,
} from "./subject-indexes-bff.core";

function mockClient(result: unknown = apiSuccess({})) {
  const call = vi.fn().mockResolvedValue(result);
  return { call, client: { request: call } as unknown as ServerApiClient };
}

function jsonRequest(path: string, body: object, method = "POST") {
  return new Request(`https://dashboard.test${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const subjectIndex = {
  id: 7,
  type: "subject_index",
  number: "12",
  code: "HAD-12",
  subject: "علوم الحديث",
  title_count: 3,
  volume_count: 4,
  cover_count: 5,
  created_at: "2026-08-01T12:00:00Z",
  updated_at: "2026-08-02T12:00:00Z",
};

const subjectIndexPayload = {
  type: "subject_index",
  number: "12",
  code: "HAD-12",
  subject: "علوم الحديث",
  title_count: 3,
  volume_count: 4,
  cover_count: 5,
};

describe("subject indexes BFF", () => {
  it("forwards the allowlisted list query to the dedicated Laravel endpoint", async () => {
    const { client, call } = mockClient(
      apiSuccess({
        data: [],
        links: { first: null, last: null, prev: null, next: null },
        meta: {
          current_page: 2,
          last_page: 2,
          per_page: 20,
          total: 21,
          from: 21,
          to: 21,
        },
      }),
    );

    expect(
      (
        await listSubjectIndexes(
          new Request(
            "https://dashboard.test/api/library-subject-indexes?search=حديث&page=2&per_page=20",
          ),
          client,
          "private-token",
        )
      ).status,
    ).toBe(200);
    expect(call).toHaveBeenCalledWith(
      "/admin/library-subject-indexes",
      expect.objectContaining({
        authorization: "Bearer private-token",
        query: { type: "subject_index", search: "حديث", page: 2, per_page: 20 },
      }),
    );
  });

  it("creates and updates a subject index with a flexible number", async () => {
    const { client, call } = mockClient(apiSuccess(subjectIndex));
    expect(
      (
        await createSubjectIndex(
          jsonRequest("/api/library-subject-indexes", subjectIndexPayload),
          client,
          "token",
        )
      ).status,
    ).toBe(201);
    expect(call.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({
        method: "POST",
        body: expect.objectContaining({ type: "subject_index", number: "12" }),
      }),
    );
    expect(
      (
        await updateSubjectIndex(
          "7",
          jsonRequest(
            "/api/library-subject-indexes/7",
            {
              number: "13-1",
              code: subjectIndex.code,
              subject: subjectIndex.subject,
              title_count: subjectIndex.title_count,
              volume_count: subjectIndex.volume_count,
              cover_count: subjectIndex.cover_count,
            },
            "PATCH",
          ),
          client,
          "token",
        )
      ).status,
    ).toBe(200);
    expect(call.mock.calls[1]?.[1]).toEqual(
      expect.objectContaining({
        method: "PATCH",
        body: expect.objectContaining({ number: "13-1" }),
      }),
    );
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("passes through Backend validation, conflict, and missing-record statuses", async () => {
    const validation = mockClient(
      apiFailure("VALIDATION_FAILED", {
        status: 422,
        fieldErrors: { number: ["The number has already been taken."] },
      }),
    );
    const validated = await createSubjectIndex(
      jsonRequest("/api/library-subject-indexes", subjectIndexPayload),
      validation.client,
      "token",
    );
    expect(validated.status).toBe(422);
    expect(validated.body).toMatchObject({
      success: false,
      error: { fieldErrors: { number: [expect.any(String)] } },
    });

    const conflict = mockClient(
      apiFailure("UNKNOWN_ERROR", {
        status: 409,
        message: "Subject index is currently used by items.",
      }),
    );
    expect((await getSubjectIndex("7", conflict.client, "token")).status).toBe(
      409,
    );

    const missing = mockClient(apiFailure("UNKNOWN_ERROR", { status: 404 }));
    expect((await getSubjectIndex("7", missing.client, "token")).status).toBe(
      404,
    );
  });

  it("uses attachments for item mutations and rejects re-parenting fields", async () => {
    const { client, call } = mockClient(
      apiSuccess({
        id: 8,
        title: "عنوان الكتاب",
        attachments: "ملحق",
        publisher: null,
        edition: null,
        publication_year: null,
        classification: null,
        notes: null,
        created_at: "2026-08-01T12:00:00Z",
        updated_at: "2026-08-01T12:00:00Z",
      }),
    );
    const payload = {
      title: "عنوان الكتاب",
      attachments: "ملحق",
      publisher: null,
      edition: null,
      publication_year: null,
      classification: null,
      notes: null,
    };
    expect(
      (
        await createSubjectIndexItem(
          "7",
          jsonRequest("/api/library-subject-indexes/7/items", payload),
          client,
          "token",
        )
      ).status,
    ).toBe(201);
    expect(call.mock.calls[0]?.[1]?.body).toEqual(
      expect.objectContaining({ attachments: "ملحق" }),
    );
    expect(
      (
        await updateSubjectIndexItem(
          "7",
          "8",
          jsonRequest(
            "/api/library-subject-indexes/7/items/8",
            { ...payload, subject_index_id: 9 },
            "PATCH",
          ),
          client,
          "token",
        )
      ).status,
    ).toBe(422);
    expect(call).toHaveBeenCalledTimes(1);
  });
});
