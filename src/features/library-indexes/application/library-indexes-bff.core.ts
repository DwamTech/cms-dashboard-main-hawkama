import {
  apiFailure,
  apiSuccess,
  type ApiResponse,
} from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import type { LibraryIndexSubmission } from "../domain/library-indexes.contracts";
import {
  libraryIndexRejectionSchema,
  libraryIndexSubmissionResponseSchema,
  isLibraryIndexSubmissionType,
} from "../domain/library-indexes.schemas";
import { presentLibraryIndexSubmission } from "./library-indexes.presenter";

export type LibraryIndexesBffResponse = { status: number; body: object };

function failure(status: number): LibraryIndexesBffResponse {
  const code =
    status === 401
      ? "AUTH_SESSION_EXPIRED"
      : status === 403
        ? "AUTH_FORBIDDEN"
        : "VALIDATION_FAILED";
  return { status, body: apiFailure(code, { status }) };
}

function response(result: ApiResponse<unknown>): LibraryIndexesBffResponse {
  return {
    status: result.success ? 200 : (result.error.status ?? 503),
    body: result,
  };
}

function validId(value: string): string | null {
  return /^[1-9]\d*$/.test(value) ? value : null;
}

async function readRejectionReason(
  request: Request,
): Promise<{ rejection_reason: string } | null> {
  try {
    const parsed = libraryIndexRejectionSchema.safeParse(await request.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function reviewLibraryIndexSubmissionBff(
  type: string,
  id: string,
  action: "approve" | "reject",
  request: Request,
  client: ServerApiClient,
  token?: string,
  backendApiUrl?: string,
): Promise<LibraryIndexesBffResponse> {
  if (!token) return failure(401);
  if (!isLibraryIndexSubmissionType(type)) return failure(404);
  const submissionId = validId(id);
  if (!submissionId) return failure(404);

  const body = action === "reject" ? await readRejectionReason(request) : {};
  if (body === null) return failure(422);

  const result = await client.request<LibraryIndexSubmission>(
    `/admin/library-indexes/submissions/${type}/${submissionId}/${action}`,
    {
      method: "POST",
      authorization: `Bearer ${token}`,
      body,
      responseSchema: libraryIndexSubmissionResponseSchema,
      cache: "no-store",
    },
  );
  return result.success
    ? {
        status: 200,
        body: apiSuccess(
          presentLibraryIndexSubmission(result.data, backendApiUrl),
          result.meta?.requestId,
        ),
      }
    : response(result);
}

export async function deleteLibraryIndexSubmissionBff(
  type: string,
  id: string,
  client: ServerApiClient,
  token?: string,
): Promise<LibraryIndexesBffResponse> {
  if (!token) return failure(401);
  if (!isLibraryIndexSubmissionType(type)) return failure(404);
  const submissionId = validId(id);
  if (!submissionId) return failure(404);

  const result = await client.request(
    `/admin/library-indexes/submissions/${type}/${submissionId}`,
    {
      method: "DELETE",
      authorization: `Bearer ${token}`,
      cache: "no-store",
    },
  );

  return response(result);
}

export function toLibraryIndexesHttpResponse(
  result: LibraryIndexesBffResponse,
): Response {
  return Response.json(result.body, {
    status: result.status,
    headers: { "cache-control": "no-store" },
  });
}

export async function saveGoldenVisitWordBff(
  request: Request,
  client: ServerApiClient,
  token?: string,
  backendApiUrl?: string,
  id?: string,
): Promise<LibraryIndexesBffResponse> {
  if (!token) return failure(401);
  if (id !== undefined && !validId(id)) return failure(404);
  let body: FormData;
  try {
    const incoming = await request.formData();
    body = new FormData();
    for (const key of [
      "name",
      "visit_date",
      "visitor_comment",
      "remove_word_image",
      "word_image",
      "image",
    ]) {
      const value = incoming.get(key);
      if (value !== null) {
        if (typeof value !== "string" && value.size > 8 * 1024 * 1024)
          return failure(413);
        body.set(key, value);
      }
    }
  } catch {
    return failure(422);
  }
  const result = await client.request<LibraryIndexSubmission>(
    `/admin/library-indexes/submissions/golden_visit${id ? `/${id}/word` : ""}`,
    {
      method: "POST",
      authorization: `Bearer ${token}`,
      body,
      responseSchema: libraryIndexSubmissionResponseSchema,
      cache: "no-store",
    },
  );
  return result.success
    ? {
        status: id ? 200 : 201,
        body: apiSuccess(
          presentLibraryIndexSubmission(result.data, backendApiUrl),
          result.meta?.requestId,
        ),
      }
    : response(result);
}
