import "server-only";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import type { ApiResponse } from "@/core/api/api-response";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { getAuthBffRuntime } from "@/server/auth-bff/runtime";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import { CategoriesRepository } from "./categories.repository";
import { categoriesBff } from "./categories-bff";
const repository = new CategoriesRepository();
export async function readCategories(query: {
  page?: number;
  per_page?: number;
}) {
  const actor = await requireDashboardPermission("donations.categories.view");
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) redirect("/login");
  return { actor, result: await repository.list(query, token) };
}
export async function readCategoryForEdit(id: string) {
  await requireDashboardPermission("donations.categories.manage");
  await requireDashboardPermission("donations.categories.view");
  if (!/^[1-9]\d*$/.test(id)) notFound();
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) redirect("/login");
  return repository.detail(id, token);
}
export function categoryReadRedirect(result: ApiResponse<unknown>) {
  if (result.success) return;
  if (result.error.status === 401 || result.error.authenticationInvalid)
    redirect("/login");
  if (result.error.status === 403) redirect("/dashboard/no-access");
  if (result.error.status === 404) notFound();
}
export async function categoryRoute(
  request: Request,
  operation: Parameters<typeof categoriesBff>[1],
  id?: string,
) {
  const runtime = getAuthBffRuntime();
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    token = undefined;
  }
  return categoriesBff(
    request,
    operation,
    {
      token,
      auth: runtime.ok ? runtime.dependencies.authRepository : undefined,
      repository,
    },
    id,
  );
}
