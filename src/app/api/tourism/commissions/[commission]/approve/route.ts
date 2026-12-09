import { serverApiClient } from "@/core/api/server-api-client";
import { toTourismHttpResponse, tourismMutationBff, tourismSchemas } from "@/features/tourism/application/tourism-admin-bff.core";
import { disabledTourismResponse, invalidTourismOriginResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ commission: string }> }) {
  const disabled = disabledTourismResponse(); if (disabled) return disabled;
  if (!isSameOriginMutation(request)) return invalidTourismOriginResponse();
  return toTourismHttpResponse(await tourismMutationBff(`commissions/${(await context.params).commission}/approve`, "POST", request, tourismSchemas.commission, undefined, serverApiClient, createAuthBffRequestContext(request).token));
}
