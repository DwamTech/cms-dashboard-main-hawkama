import { serverApiClient } from "@/core/api/server-api-client";
import {
  deleteIdentityImage,
  toSettingsHttpResponse,
  uploadIdentityImage,
} from "@/features/settings/settings-bff.core";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ slot: string }> };

const forbidden = () =>
  toSettingsHttpResponse({
    status: 403,
    body: {
      success: false,
      error: { code: "AUTH_FORBIDDEN", message: "Invalid request origin." },
    },
  });

export async function POST(request: Request, { params }: Context): Promise<Response> {
  if (!isSameOriginMutation(request)) return forbidden();
  const { slot } = await params;
  return toSettingsHttpResponse(
    await uploadIdentityImage(
      request,
      slot,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  if (!isSameOriginMutation(request)) return forbidden();
  const { slot } = await params;
  return toSettingsHttpResponse(
    await deleteIdentityImage(
      slot,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}
