import { z } from "zod";
import { apiFailure } from "@/core/api/api-response";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import { loadServerAuthState } from "@/server/dal/server-auth-state.core";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import {
  actionStates,
  projectActions,
  projectWriteSchema,
  targetMinor,
  type ProjectAction,
  type ProjectCreate,
} from "./projects.contracts";
import type { ProjectsRepository } from "./projects.repository";
export type ProjectBffDependencies = {
  token: string | undefined;
  currency: string | undefined;
  auth: { getCurrentAdmin(token: string): Promise<AdminSummary> } | undefined;
  repository: ProjectsRepository;
};
const fail = (
  status: number,
  code: Parameters<typeof apiFailure>[0],
  message?: string,
) =>
  Response.json(apiFailure(code, { status, ...(message ? { message } : {}) }), {
    status,
    headers: { "Cache-Control": "no-store" },
  });
export async function projectBff(
  request: Request,
  operation: "detail" | "create" | "update" | "transition",
  deps: ProjectBffDependencies,
  id?: string,
  action?: string,
) {
  const write = operation !== "detail";
  if (write && !isSameOriginMutation(request))
    return fail(403, "AUTH_FORBIDDEN");
  const state = await loadServerAuthState(deps.token, deps.auth);
  if (state.status === "unauthenticated")
    return fail(
      state.reason === "forbidden" ? 403 : 401,
      state.reason === "forbidden" ? "AUTH_FORBIDDEN" : "AUTH_SESSION_EXPIRED",
    );
  if (state.status === "unavailable") return fail(503, "BACKEND_UNAVAILABLE");
  if (
    !hasDashboardPermission(
      state.admin,
      write ? "donations.projects.manage" : "donations.projects.view",
    )
  )
    return fail(403, "AUTH_FORBIDDEN");
  if (operation !== "create" && (!id || !/^[1-9]\d*$/.test(id)))
    return fail(404, "UNKNOWN_ERROR");
  if (
    operation === "transition" &&
    !projectActions.includes(action as ProjectAction)
  )
    return fail(404, "UNKNOWN_ERROR");
  let target: string | undefined;
  let result;
  if (operation === "detail")
    result = await deps.repository.detail(id!, deps.token!);
  else {
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return fail(400, "REQUEST_BODY_INVALID");
    }
    if (operation === "create" && !deps.currency)
      return fail(
        503,
        "BACKEND_UNAVAILABLE",
        "لم يتم تأكيد عملة المشاريع. إنشاء المشاريع غير متاح حالياً.",
      );
    const parsed = (
      operation === "transition"
        ? z.strictObject({})
        : projectWriteSchema(deps.currency, operation === "create")
    ).safeParse(raw);
    if (!parsed.success)
      return Response.json(
        apiFailure("VALIDATION_FAILED", {
          status: 422,
          fieldErrors: Object.fromEntries(
            Object.entries(parsed.error.flatten().fieldErrors).flatMap(
              ([key, value]) => (value ? [[key, value]] : []),
            ),
          ),
        }),
        { status: 422, headers: { "Cache-Control": "no-store" } },
      );
    if (operation === "transition")
      result = await deps.repository.transition(
        id!,
        action as ProjectAction,
        deps.token!,
      );
    else {
      const body = parsed.data as ReturnType<
        ReturnType<typeof projectWriteSchema>["parse"]
      >;
      target = "target_amount" in body ? body.target_amount : undefined;
      // Laravel converts PATCH targets using its current configured currency,
      // while retaining the project's stored currency. Verify both agree before
      // writing; a historical project may use a different currency.
      if (operation === "update" && target !== undefined) {
        if (!hasDashboardPermission(state.admin, "donations.projects.view"))
          return fail(403, "AUTH_FORBIDDEN");
        const current = await deps.repository.detail(id!, deps.token!);
        if (!current.success)
          return Response.json(current, {
            status: current.error.status ?? 503,
            headers: { "Cache-Control": "no-store" },
          });
        if (current.data.data.currency !== deps.currency)
          return fail(
            422,
            "VALIDATION_FAILED",
            "عملة المشروع تختلف عن العملة المعتمدة حالياً. تعديل المبلغ غير متاح.",
          );
      }
      result =
        operation === "create"
          ? await deps.repository.create(body as ProjectCreate, deps.token!)
          : await deps.repository.update(id!, body, deps.token!);
    }
  }
  if (result.success) {
    const project = result.data.data;
    if (
      operation === "transition" &&
      project.status !== actionStates[action as ProjectAction]
    )
      return fail(502, "INVALID_BACKEND_RESPONSE");
    if (operation === "create" && project.status !== "draft")
      return fail(502, "INVALID_BACKEND_RESPONSE");
    if (
      target !== undefined &&
      (project.currency !== deps.currency ||
        BigInt(project.target_amount_minor) !==
          targetMinor(target, deps.currency!))
    )
      return fail(502, "INVALID_BACKEND_RESPONSE");
  }
  return Response.json(result, {
    status: result.success
      ? operation === "create"
        ? 201
        : 200
      : (result.error.status ?? 503),
    headers: { "Cache-Control": "no-store" },
  });
}
