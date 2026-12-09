import { serverApiClient } from "@/core/api/server-api-client";
import { packageBff, packageResponse } from "@/features/tourism/application/tourism-package-bff";
import { disabledTourismResponse, invalidTourismOriginResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
export const runtime = "nodejs";
export async function GET(request: Request) { const disabled=disabledTourismResponse(); if(disabled)return disabled; return packageResponse(await packageBff("packages",request,serverApiClient,createAuthBffRequestContext(request).token)); }
export async function POST(request: Request) { const disabled=disabledTourismResponse(); if(disabled)return disabled; if(!isSameOriginMutation(request))return invalidTourismOriginResponse(); return packageResponse(await packageBff("packages",request,serverApiClient,createAuthBffRequestContext(request).token)); }
