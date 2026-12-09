import { apiFailure } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import { z } from "zod";

export async function packageBff(path: string, request: Request, client: ServerApiClient, token?: string) {
  if (!token) return { status: 401, body: apiFailure("AUTH_SESSION_EXPIRED", { status: 401 }) };
  const method = request.method as "GET" | "POST" | "PATCH" | "DELETE";
  let body: unknown;
  if (!["GET", "DELETE"].includes(method)) {
    try {
      body = request.headers.get("content-type")?.includes("multipart/form-data")
        ? await request.formData()
        : await request.json();
    } catch {
      return { status: 400, body: apiFailure("REQUEST_BODY_INVALID", { status: 400 }) };
    }
  }
  const result = await client.request(`/admin/tourism/${path}`, {
    method,
    authorization: `Bearer ${token}`,
    ...(method === "GET"
      ? { query: Object.fromEntries(new URL(request.url).searchParams.entries()) }
      : {}),
    ...(body === undefined ? {} : { body }),
    ...(body instanceof FormData && method === "PATCH" ? { multipartMethodOverride: "PATCH" as const } : {}),
    responseSchema: z.any(),
    cache: "no-store",
  });
  return { status: result.success ? (method === "POST" && path === "packages" ? 201 : 200) : (result.error.status ?? 503), body: result };
}

export function packageResponse(result: { status: number; body: object }) {
  return Response.json(result.body, { status: result.status, headers: { "cache-control": "no-store" } });
}
