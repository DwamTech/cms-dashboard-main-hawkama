import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { serverApiClient } from "@/core/api/server-api-client";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import {
  supportManagementSchema,
  unavailableSupportManagement,
} from "./support-management.contracts";
export const getSupportManagement = cache(async () => {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return unavailableSupportManagement;
  const result = await serverApiClient.request(
    "/admin/support-management/capabilities",
    {
      authorization: `Bearer ${token}`,
      responseSchema: supportManagementSchema,
      cache: "no-store",
    },
  );
  return result.success ? result.data : unavailableSupportManagement;
});

export async function requireSupportManagement(
  kind?: "individual" | "institutional",
) {
  await requireDashboardPermission("support_requests.manage");
  const capabilities = await getSupportManagement();
  if (
    !capabilities.available ||
    capabilities.types.length === 0 ||
    (kind && !capabilities.types.includes(kind))
  )
    notFound();
  return capabilities;
}
