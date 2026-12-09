import {
  apiFailure,
  type ApiErrorCode,
  type ApiResponse,
} from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  createSubjectIndexItemSchema,
  createSubjectIndexSchema,
  subjectIndexDeleteResponseSchema,
  subjectIndexDetailResponseSchema,
  subjectIndexItemDeleteResponseSchema,
  subjectIndexItemDetailResponseSchema,
  subjectIndexItemsPageSchema,
  subjectIndexesPageSchema,
  subjectIndexItemsQuerySchema,
  subjectIndexesQuerySchema,
  updateSubjectIndexItemSchema,
  updateSubjectIndexSchema,
} from "../domain/subject-indexes.schemas";
import type { LibraryIndexType } from "../domain/subject-indexes.contracts";

export type SubjectIndexesBffResponse = { status: number; body: object };

const auth = (token: string) => ({ authorization: `Bearer ${token}` });

function failure(status: number): SubjectIndexesBffResponse {
  const code: ApiErrorCode =
    status === 401
      ? "AUTH_SESSION_EXPIRED"
      : status === 403
        ? "AUTH_FORBIDDEN"
        : status === 400
          ? "REQUEST_BODY_INVALID"
          : "VALIDATION_FAILED";
  return { status, body: apiFailure(code, { status }) };
}

function response(
  result: ApiResponse<unknown>,
  successStatus = 200,
): SubjectIndexesBffResponse {
  return {
    status: result.success ? successStatus : (result.error.status ?? 503),
    body: result,
  };
}

function validId(value: string): string | null {
  return /^[1-9]\d*$/.test(value) ? value : null;
}

async function validatedJson<T>(
  request: Request,
  schema: {
    safeParse: (
      value: unknown,
    ) => { success: true; data: T } | { success: false };
  },
): Promise<T | null> {
  try {
    const parsed = schema.safeParse(await request.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function listSubjectIndexes(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const parsed = subjectIndexesQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams.entries()),
  );
  if (!parsed.success) return failure(422);
  return response(
    await client.request("/admin/library-subject-indexes", {
      ...auth(token),
      query: parsed.data,
      responseSchema: subjectIndexesPageSchema,
      cache: "no-store",
    }),
  );
}

export async function getSubjectIndex(
  id: string,
  client: ServerApiClient,
  token?: string,
  type: LibraryIndexType = "subject_index",
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const subjectIndexId = validId(id);
  if (!subjectIndexId) return failure(404);
  return response(
    await client.request(`/admin/library-subject-indexes/${subjectIndexId}`, {
      ...auth(token),
      query: { type },
      responseSchema: subjectIndexDetailResponseSchema,
      cache: "no-store",
    }),
  );
}

export async function createSubjectIndex(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const body = await validatedJson(request, createSubjectIndexSchema);
  const type = new URL(request.url).searchParams.get("type") ?? "subject_index";
  if (!body || body.type !== type) return failure(422);
  return response(
    await client.request("/admin/library-subject-indexes", {
      method: "POST",
      ...auth(token),
      body,
      responseSchema: subjectIndexDetailResponseSchema,
      cache: "no-store",
    }),
    201,
  );
}

export async function updateSubjectIndex(
  id: string,
  request: Request,
  client: ServerApiClient,
  token?: string,
  type: LibraryIndexType = "subject_index",
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const subjectIndexId = validId(id);
  if (!subjectIndexId) return failure(404);
  const body = await validatedJson(request, updateSubjectIndexSchema);
  if (!body) return failure(422);
  return response(
    await client.request(`/admin/library-subject-indexes/${subjectIndexId}`, {
      method: "PATCH",
      ...auth(token),
      query: { type },
      body,
      responseSchema: subjectIndexDetailResponseSchema,
      cache: "no-store",
    }),
  );
}

export async function deleteSubjectIndex(
  id: string,
  client: ServerApiClient,
  token?: string,
  type: LibraryIndexType = "subject_index",
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const subjectIndexId = validId(id);
  if (!subjectIndexId) return failure(404);
  return response(
    await client.request(`/admin/library-subject-indexes/${subjectIndexId}`, {
      method: "DELETE",
      ...auth(token),
      query: { type },
      responseSchema: subjectIndexDeleteResponseSchema,
      cache: "no-store",
    }),
  );
}

export async function listSubjectIndexItems(
  subjectIndexId: string,
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const parentId = validId(subjectIndexId);
  if (!parentId) return failure(404);
  const parsed = subjectIndexItemsQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams.entries()),
  );
  if (!parsed.success) return failure(422);
  return response(
    await client.request(`/admin/library-subject-indexes/${parentId}/items`, {
      ...auth(token),
      query: parsed.data,
      responseSchema: subjectIndexItemsPageSchema,
      cache: "no-store",
    }),
  );
}

export async function getSubjectIndexItem(
  subjectIndexId: string,
  itemId: string,
  client: ServerApiClient,
  token?: string,
  type: LibraryIndexType = "subject_index",
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const parentId = validId(subjectIndexId);
  const childId = validId(itemId);
  if (!parentId || !childId) return failure(404);
  return response(
    await client.request(
      `/admin/library-subject-indexes/${parentId}/items/${childId}`,
      {
        ...auth(token),
        query: { type },
        responseSchema: subjectIndexItemDetailResponseSchema,
        cache: "no-store",
      },
    ),
  );
}

export async function createSubjectIndexItem(
  subjectIndexId: string,
  request: Request,
  client: ServerApiClient,
  token?: string,
  type: LibraryIndexType = "subject_index",
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const parentId = validId(subjectIndexId);
  if (!parentId) return failure(404);
  const body = await validatedJson(request, createSubjectIndexItemSchema);
  if (!body) return failure(422);
  return response(
    await client.request(`/admin/library-subject-indexes/${parentId}/items`, {
      method: "POST",
      ...auth(token),
      query: { type },
      body,
      responseSchema: subjectIndexItemDetailResponseSchema,
      cache: "no-store",
    }),
    201,
  );
}

export async function updateSubjectIndexItem(
  subjectIndexId: string,
  itemId: string,
  request: Request,
  client: ServerApiClient,
  token?: string,
  type: LibraryIndexType = "subject_index",
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const parentId = validId(subjectIndexId);
  const childId = validId(itemId);
  if (!parentId || !childId) return failure(404);
  const body = await validatedJson(request, updateSubjectIndexItemSchema);
  if (!body) return failure(422);
  return response(
    await client.request(
      `/admin/library-subject-indexes/${parentId}/items/${childId}`,
      {
        method: "PATCH",
        ...auth(token),
        query: { type },
        body,
        responseSchema: subjectIndexItemDetailResponseSchema,
        cache: "no-store",
      },
    ),
  );
}

export async function deleteSubjectIndexItem(
  subjectIndexId: string,
  itemId: string,
  client: ServerApiClient,
  token?: string,
  type: LibraryIndexType = "subject_index",
): Promise<SubjectIndexesBffResponse> {
  if (!token) return failure(401);
  const parentId = validId(subjectIndexId);
  const childId = validId(itemId);
  if (!parentId || !childId) return failure(404);
  return response(
    await client.request(
      `/admin/library-subject-indexes/${parentId}/items/${childId}`,
      {
        method: "DELETE",
        ...auth(token),
        query: { type },
        responseSchema: subjectIndexItemDeleteResponseSchema,
        cache: "no-store",
      },
    ),
  );
}

export function toSubjectIndexesHttpResponse(
  result: SubjectIndexesBffResponse,
): Response {
  return Response.json(result.body, {
    status: result.status,
    headers: { "cache-control": "no-store" },
  });
}
