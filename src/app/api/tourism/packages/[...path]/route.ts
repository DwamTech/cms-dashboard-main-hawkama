import { serverApiClient } from "@/core/api/server-api-client";
import { packageBff, packageResponse } from "@/features/tourism/application/tourism-package-bff";
import { disabledTourismResponse, invalidTourismOriginResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
export const runtime = "nodejs";
type Context={params:Promise<{path:string[]}>};
async function handle(request:Request, context:Context) { const disabled=disabledTourismResponse(); if(disabled)return disabled; if(request.method!=="GET"&&!isSameOriginMutation(request))return invalidTourismOriginResponse(); return packageResponse(await packageBff(`packages/${(await context.params).path.join("/")}`,request,serverApiClient,createAuthBffRequestContext(request).token)); }
export const GET=handle; export const POST=handle; export const PATCH=handle; export const DELETE=handle;
