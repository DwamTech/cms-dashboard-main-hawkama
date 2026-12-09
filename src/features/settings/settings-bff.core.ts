import { apiFailure, type ApiResponse } from "../../core/api/api-response";
import type { ServerApiClient } from "../../core/api/server-api-client.core";

import {
  businessSettingsSchema,
  familyUpdateResponseSchema,
  messageResponseSchema,
  phoneSettingsSchema,
  siteContactSchema,
  siteContactUpdateResponseSchema,
  siteContactUpdateSchema,
  siteIdentityImageSlots,
  siteIdentityResponseSchema,
  siteIdentityUpdateSchema,
  siteStatusSchema,
  siteStatusUpdateResponseSchema,
  socialSettingsSchema,
  supportBulkUpdateSchema,
  supportSettingsSchema,
  supportSettingUpdateSchema,
} from "./settings.contracts";

export type SettingsBffResponse = { status: number; body: object };

function response(
  result: ApiResponse<unknown>,
  successStatus = 200,
): SettingsBffResponse {
  return {
    status: result.success ? successStatus : (result.error.status ?? 503),
    body: result,
  };
}

function failure(status: number): SettingsBffResponse {
  const code =
    status === 401
      ? "AUTH_SESSION_EXPIRED"
      : status === 403
        ? "AUTH_FORBIDDEN"
        : "VALIDATION_FAILED";
  return { status, body: apiFailure(code, { status }) };
}

async function json(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

function authorization(token: string) {
  return { authorization: `Bearer ${token}` };
}

export async function getContact(
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  return response(
    await client.request("/admin/site-contact", {
      ...authorization(token),
      responseSchema: siteContactSchema,
      cache: "no-store",
    }),
  );
}

export async function updateContact(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  const input = siteContactUpdateSchema.safeParse(await json(request));
  if (!input.success) return failure(422);
  return response(
    await client.request("/admin/site-contact", {
      method: "PUT",
      ...authorization(token),
      body: input.data,
      responseSchema: siteContactUpdateResponseSchema,
      cache: "no-store",
    }),
  );
}

const contactFamilies = {
  social: {
    schema: socialSettingsSchema,
    endpoint: "/admin/site-contact/social",
  },
  phones: {
    schema: phoneSettingsSchema,
    endpoint: "/admin/site-contact/phones",
  },
  business: {
    schema: businessSettingsSchema,
    endpoint: "/admin/site-contact/business",
  },
} as const;

export type ContactFamily = keyof typeof contactFamilies;

export async function updateContactFamily(
  family: string,
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  if (!(family in contactFamilies)) return failure(404);
  const contract = contactFamilies[family as ContactFamily];
  const input = contract.schema.safeParse(await json(request));
  if (!input.success) return failure(422);
  return response(
    await client.request(contract.endpoint, {
      method: "PUT",
      ...authorization(token),
      body: input.data,
      responseSchema: familyUpdateResponseSchema,
      cache: "no-store",
    }),
  );
}

export async function getSupport(
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  return response(
    await client.request("/admin/support/settings/update-all", {
      ...authorization(token),
      responseSchema: supportSettingsSchema,
      cache: "no-store",
    }),
  );
}

export async function updateSupport(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  const input = supportSettingUpdateSchema.safeParse(await json(request));
  if (!input.success) return failure(422);
  return response(
    await client.request("/admin/support/settings/update", {
      method: "POST",
      ...authorization(token),
      body: { key: input.data.key, value: String(input.data.value) },
      responseSchema: messageResponseSchema,
      cache: "no-store",
    }),
  );
}

export async function updateSupportBulk(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  const input = supportBulkUpdateSchema.safeParse(await json(request));
  if (!input.success) return failure(422);
  return response(
    await client.request("/admin/support/settings/update-all", {
      method: "POST",
      ...authorization(token),
      body: { value: String(input.data.value) },
      responseSchema: messageResponseSchema,
      cache: "no-store",
    }),
  );
}

export async function getSiteStatus(
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  const adminSettings = await client.request(
    "/admin/support/settings/update-all",
    {
      ...authorization(token),
      responseSchema: supportSettingsSchema,
      cache: "no-store",
    },
  );
  if (!adminSettings.success) return response(adminSettings);
  return response({
    success: true,
    data: siteStatusSchema.parse({ status: adminSettings.data.site_status }),
  });
}

export async function updateSiteStatus(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  const input = siteStatusSchema.safeParse(await json(request));
  if (!input.success) return failure(422);
  return response(
    await client.request("/admin/site/status", {
      method: "POST",
      ...authorization(token),
      body: input.data,
      responseSchema: siteStatusUpdateResponseSchema,
      cache: "no-store",
    }),
  );
}


export async function getIdentity(
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  const result = await client.request("/admin/site-identity", {
    ...authorization(token),
    responseSchema: siteIdentityResponseSchema,
    cache: "no-store",
  });
  return response(result.success ? { success: true, data: result.data.data } : result);
}

export async function updateIdentity(
  request: Request,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  const input = siteIdentityUpdateSchema.safeParse(await json(request));
  if (!input.success) return failure(422);
  const result = await client.request("/admin/site-identity", {
    method: "PUT",
    ...authorization(token),
    body: input.data,
    responseSchema: siteIdentityResponseSchema,
    cache: "no-store",
  });
  return response(result.success ? { success: true, data: result.data.data } : result);
}

const identityImageTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function uploadIdentityImage(
  request: Request,
  slot: string,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  if (!(siteIdentityImageSlots as readonly string[]).includes(slot)) return failure(404);
  let file: FormDataEntryValue | null = null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return failure(422);
  }
  // Fast local checks only; Laravel validates the content and re-encodes the image.
  if (!(file instanceof File) || file.size === 0 || file.size > 2 * 1024 * 1024 || !identityImageTypes.has(file.type)) {
    return failure(422);
  }
  const body = new FormData();
  body.set("file", file, file.name);
  const result = await client.request(`/admin/site-identity/${slot}`, {
    method: "POST",
    ...authorization(token),
    body,
    responseSchema: siteIdentityResponseSchema,
    cache: "no-store",
    timeoutMs: 60_000,
  });
  return response(result.success ? { success: true, data: result.data.data } : result, 201);
}

export async function deleteIdentityImage(
  slot: string,
  client: ServerApiClient,
  token?: string,
): Promise<SettingsBffResponse> {
  if (!token) return failure(401);
  if (!(siteIdentityImageSlots as readonly string[]).includes(slot)) return failure(404);
  const result = await client.request(`/admin/site-identity/${slot}`, {
    method: "DELETE",
    ...authorization(token),
    responseSchema: siteIdentityResponseSchema,
    cache: "no-store",
  });
  return response(result.success ? { success: true, data: result.data.data } : result);
}

export function toSettingsHttpResponse(result: SettingsBffResponse): Response {
  return Response.json(result.body, {
    status: result.status,
    headers: { "cache-control": "no-store" },
  });
}
