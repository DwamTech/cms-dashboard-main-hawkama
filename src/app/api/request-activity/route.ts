import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { refreshDashboardModules } from "@/server/modules/dashboard-modules";
import { loadRequestActivity } from "@/features/request-activity/request-activity.core";
import { requestCategories } from "@/features/request-activity/request-activity.contracts";
import { getServerAuthState } from "@/server/dal/app-auth-guards";
import {
  hasDashboardPermission,
  isDashboardAdmin,
} from "@/core/authorization/dashboard-access";

export async function GET(request: Request) {
  const headers = { "cache-control": "private, no-store", vary: "Cookie" };
  const { token } = createAuthBffRequestContext(request);
  if (!token) return new Response(null, { status: 401, headers });
  const auth = await getServerAuthState();
  if (auth.status !== "authenticated")
    return new Response(null, {
      status: auth.status === "unavailable" ? 503 : 401,
      headers,
    });
  const modules = await refreshDashboardModules();
  const selected =
    new URL(request.url).searchParams.get("categories")?.split(",") ?? [];
  const categories = requestCategories.filter(
    (category) =>
      selected.includes(category) &&
      (category === "individual" || category === "institutional"
        ? hasDashboardPermission(auth.admin, "support_requests.manage")
        : modules.feedback && isDashboardAdmin(auth.admin)),
  );
  return Response.json(
    await loadRequestActivity(serverApiClient, token, categories),
    { headers },
  );
}
