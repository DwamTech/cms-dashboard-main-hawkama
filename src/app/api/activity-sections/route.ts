import { serverApiClient } from "@/core/api/server-api-client";
import { createSection, listSections, toSectionsHttpResponse } from "@/features/sections/sections-bff.core";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
export const runtime = "nodejs";
const backendBasePath = "/admin/activity-sections";
export async function GET(request: Request) {
  return toSectionsHttpResponse(await listSections(request, serverApiClient, createAuthBffRequestContext(request).token, backendBasePath));
}
export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) return toSectionsHttpResponse({ status: 403, body: { success: false, error: { code: "AUTH_FORBIDDEN", message: "Invalid request origin." } } });
  return toSectionsHttpResponse(await createSection(request, serverApiClient, createAuthBffRequestContext(request).token, backendBasePath));
}
