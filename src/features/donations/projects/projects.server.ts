import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { serverEnv } from "@/core/env/server";
import { mediaPreviewUrl } from "../project-media/media.contracts";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import { getAuthBffRuntime } from "@/server/auth-bff/runtime";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { CategoriesRepository } from "../categories/categories.repository";
import { ProjectsRepository } from "./projects.repository";
import { projectBff } from "./projects-bff";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import type { Category } from "../categories/categories.contracts";
import type { ProjectDetail } from "./projects.contracts";
const projects = new ProjectsRepository(),
  categories = new CategoriesRepository();
export const configuredProjectCurrency = serverEnv.DONATIONS_PROJECT_CURRENCY;
async function token() {
  const value = (await cookies()).get(sessionCookieName)?.value;
  if (!value) redirect("/login");
  return value;
}
export async function projectFormCategories(actor: AdminSummary) {
  if (!hasDashboardPermission(actor, "donations.categories.view"))
    return { allowed: false, available: false, items: [] as Category[] };
  const session = await token();
  const items: Category[] = [];
  for (let page = 1; ; page++) {
    const result = await categories.list({ page, per_page: 100 }, session);
    if (!result.success)
      return { allowed: true, available: false, items: [] as Category[] };
    if (result.data.current_page !== page)
      return { allowed: true, available: false, items: [] as Category[] };
    items.push(...result.data.data);
    if (page >= result.data.last_page)
      return { allowed: true, available: true, items };
    // Fail visibly rather than silently truncating an unbounded/malformed catalog.
    if (page >= 1000)
      return { allowed: true, available: false, items: [] as Category[] };
  }
}
export async function readProject(id: string, edit = false) {
  if (edit) await requireDashboardPermission("donations.projects.manage");
  const actor = await requireDashboardPermission("donations.projects.view");
  if (!/^[1-9]\d*$/.test(id)) notFound();
  const result = await projects.detail(id, await token());
  if (!result.success) {
    if (result.error.status === 401 || result.error.authenticationInvalid)
      redirect("/login");
    if (result.error.status === 403) redirect("/dashboard/no-access");
    if (result.error.status === 404) notFound();
  }
  return { actor, result };
}
export function publicProjectMedia(project: ProjectDetail) {
  const backend = serverEnv.BACKEND_API_URL;
  if (!backend) return [];
  return [
    project.cover_image,
    ...project.gallery_images,
    ...project.videos,
  ].flatMap((item) => {
    if (!item) return [];
    const resolved = mediaPreviewUrl(item, backend);
    if (!resolved) return [];
    return [
      {
        id: item.id,
        type: item.type,
        url: resolved,
        caption: item.caption,
      },
    ];
  });
}
export async function projectRoute(
  request: Request,
  operation: Parameters<typeof projectBff>[1],
  id?: string,
  action?: string,
) {
  let session: string | undefined;
  try {
    session = createAuthBffRequestContext(request).token;
  } catch {
    session = undefined;
  }
  const runtime = getAuthBffRuntime();
  return projectBff(
    request,
    operation,
    {
      token: session,
      currency: configuredProjectCurrency,
      auth: runtime.ok ? runtime.dependencies.authRepository : undefined,
      repository: projects,
    },
    id,
    action,
  );
}
