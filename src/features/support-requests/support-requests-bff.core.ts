import { apiFailure, type ApiResponse } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  previousSupportRequestsSchema,
  supportRequestDetailSchema,
  institutionalSupportRequestPageSchema,
  institutionalSupportRequestDetailSchema,
  supportRequestPageSchema,
  supportRequestQuerySchema,
  supportRequestUpdateSchema,
} from "./support-requests.contracts";

export type SupportRequestsBffResponse = { status: number; body: object };

const auth = (token: string) => ({ authorization: `Bearer ${token}` });

function response(result: ApiResponse<unknown>): SupportRequestsBffResponse {
  return {
    status: result.success ? 200 : (result.error.status ?? 503),
    body: result,
  };
}

function failure(status: number): SupportRequestsBffResponse {
  return {
    status,
    body: apiFailure(
      status === 401
        ? "AUTH_SESSION_EXPIRED"
        : status === 403
          ? "AUTH_FORBIDDEN"
          : "VALIDATION_FAILED",
      { status },
    ),
  };
}

function validId(value: string): string | null {
  return /^[1-9]\d*$/.test(value) ? value : null;
}

export async function listSupportRequests(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SupportRequestsBffResponse> {
  if (!token) return failure(401);
  const search = new URL(request.url).searchParams;
  const parsed = supportRequestQuerySchema.safeParse({
    ...(search.get("storage_state")
      ? { storage_state: search.get("storage_state") }
      : {}),
    ...(search.get("status") ? { status: search.get("status") } : {}),
    ...(search.get("search") ? { search: search.get("search") } : {}),
    ...(search.get("date_from") ? { date_from: search.get("date_from") } : {}),
    ...(search.get("date_to") ? { date_to: search.get("date_to") } : {}),
    page: search.get("page") ?? 1,
    per_page: search.get("per_page") ?? 20,
  });
  if (!parsed.success) return failure(422);

  return response(
    await client.request("/admin/support-management/individual", {
      ...auth(token),
      query: parsed.data,
      responseSchema: supportRequestPageSchema,
      cache: "no-store",
    }),
  );
}

export async function listInstitutionalSupportRequests(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SupportRequestsBffResponse> {
  if (!token) return failure(401);
  const search = new URL(request.url).searchParams;
  const parsed = supportRequestQuerySchema.safeParse({
    ...(search.get("storage_state")
      ? { storage_state: search.get("storage_state") }
      : {}),
    ...(search.get("status") ? { status: search.get("status") } : {}),
    ...(search.get("search") ? { search: search.get("search") } : {}),
    ...(search.get("date_from") ? { date_from: search.get("date_from") } : {}),
    ...(search.get("date_to") ? { date_to: search.get("date_to") } : {}),
    page: search.get("page") ?? 1,
    per_page: search.get("per_page") ?? 20,
  });
  if (!parsed.success) return failure(422);

  return response(
    await client.request("/admin/support-management/institutional", {
      ...auth(token),
      query: parsed.data,
      responseSchema: institutionalSupportRequestPageSchema,
      cache: "no-store",
    }),
  );
}

export async function getInstitutionalSupportRequest(
  id: string,
  client: ServerApiClient,
  token?: string,
): Promise<SupportRequestsBffResponse> {
  if (!token) return failure(401);
  const requestId = validId(id);
  if (!requestId) return failure(404);

  return response(
    await client.request(
      `/admin/support-management/institutional/${requestId}`,
      {
        ...auth(token),
        responseSchema: institutionalSupportRequestDetailSchema,
        cache: "no-store",
      },
    ),
  );
}

export async function updateInstitutionalSupportRequest(
  id: string,
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SupportRequestsBffResponse> {
  if (!token) return failure(401);
  const requestId = validId(id);
  if (!requestId) return failure(404);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return failure(400);
  }
  const parsed = supportRequestUpdateSchema.safeParse(body);
  if (!parsed.success) return failure(422);

  return response(
    await client.request(
      `/admin/support-management/institutional/${requestId}`,
      {
        method: "PATCH",
        ...auth(token),
        body: parsed.data,
        responseSchema: institutionalSupportRequestDetailSchema,
        cache: "no-store",
      },
    ),
  );
}

export async function getSupportRequest(
  id: string,
  client: ServerApiClient,
  token?: string,
): Promise<SupportRequestsBffResponse> {
  if (!token) return failure(401);
  const requestId = validId(id);
  if (!requestId) return failure(404);
  return response(
    await client.request(`/admin/support-management/individual/${requestId}`, {
      ...auth(token),
      responseSchema: supportRequestDetailSchema,
      cache: "no-store",
    }),
  );
}

export async function updateSupportRequest(
  id: string,
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SupportRequestsBffResponse> {
  if (!token) return failure(401);
  const requestId = validId(id);
  if (!requestId) return failure(404);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return failure(400);
  }
  const parsed = supportRequestUpdateSchema.safeParse(body);
  if (!parsed.success) return failure(422);
  return response(
    await client.request(`/admin/support-management/individual/${requestId}`, {
      method: "PATCH",
      ...auth(token),
      body: parsed.data,
      responseSchema: supportRequestDetailSchema,
      cache: "no-store",
    }),
  );
}

export async function getPreviousSupportRequests(
  kind: string,
  id: string,
  page: string,
  client: ServerApiClient,
  token?: string,
): Promise<SupportRequestsBffResponse> {
  if (!token) return failure(401);
  const requestId = validId(id);
  if (!requestId || !["individual", "institutional"].includes(kind))
    return failure(404);
  if (!/^[1-9][0-9]{0,2}$/.test(page) || Number(page) > 500)
    return failure(422);
  return response(
    await client.request(
      `/admin/support-management/${kind}/${requestId}/previous`,
      {
        ...auth(token),
        query: { page },
        responseSchema: previousSupportRequestsSchema,
        cache: "no-store",
      },
    ),
  );
}

export function toSupportRequestsHttpResponse(
  result: SupportRequestsBffResponse,
): Response {
  return Response.json(result.body, {
    status: result.status,
    headers: { "cache-control": "private, no-store, max-age=0" },
  });
}
