import { apiFailure, type ApiResponse } from "@/core/api/api-response";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import { loadServerAuthState } from "@/server/dal/server-auth-state.core";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import {
  categoryInputSchema,
  categoryPatchSchema,
  categoryQuery,
  type CategoryInput,
} from "./categories.contracts";
import type { CategoriesRepository } from "./categories.repository";
type Operation = "list" | "detail" | "create" | "update" | "remove";
export type CategoriesBffDependencies = {
  token: string | undefined;
  auth: { getCurrentAdmin(token: string): Promise<AdminSummary> } | undefined;
  repository: CategoriesRepository;
};
const failure = (status: number, code: Parameters<typeof apiFailure>[0]) =>
  Response.json(apiFailure(code, { status }), {
    status,
    headers: { "Cache-Control": "no-store" },
  });
export async function categoriesBff(
  request: Request,
  operation: Operation,
  deps: CategoriesBffDependencies,
  id?: string,
) {
  const write = ["create", "update", "remove"].includes(operation);
  if (write && !isSameOriginMutation(request))
    return failure(403, "AUTH_FORBIDDEN");
  const state = await loadServerAuthState(deps.token, deps.auth);
  if (state.status === "unauthenticated")
    return failure(
      state.reason === "forbidden" ? 403 : 401,
      state.reason === "forbidden" ? "AUTH_FORBIDDEN" : "AUTH_SESSION_EXPIRED",
    );
  if (state.status === "unavailable")
    return failure(503, "BACKEND_UNAVAILABLE");
  if (
    !hasDashboardPermission(
      state.admin,
      write ? "donations.categories.manage" : "donations.categories.view",
    )
  )
    return failure(403, "AUTH_FORBIDDEN");
  if (
    ["detail", "update", "remove"].includes(operation) &&
    (!id || !/^[1-9]\d*$/.test(id))
  )
    return failure(404, "UNKNOWN_ERROR");
  let result: ApiResponse<unknown>;
  if (operation === "list") {
    const params = new URL(request.url).searchParams;
    result = await deps.repository.list(
      categoryQuery(Object.fromEntries(params)),
      deps.token!,
    );
  } else if (operation === "detail")
    result = await deps.repository.detail(id!, deps.token!);
  else if (operation === "remove")
    result = await deps.repository.remove(id!, deps.token!);
  else {
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return failure(400, "REQUEST_BODY_INVALID");
    }
    const parsed = (
      operation === "create" ? categoryInputSchema : categoryPatchSchema
    ).safeParse(raw);
    if (!parsed.success)
      return Response.json(
        apiFailure("VALIDATION_FAILED", {
          status: 422,
          fieldErrors: parsed.error.flatten().fieldErrors,
        }),
        { status: 422, headers: { "Cache-Control": "no-store" } },
      );
    result =
      operation === "create"
        ? await deps.repository.create(
            parsed.data as CategoryInput,
            deps.token!,
          )
        : await deps.repository.update(id!, parsed.data, deps.token!);
  }
  if (result.success && operation === "remove")
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  return Response.json(result, {
    status: result.success
      ? operation === "create"
        ? 201
        : 200
      : (result.error.status ?? 503),
    headers: { "Cache-Control": "no-store" },
  });
}
