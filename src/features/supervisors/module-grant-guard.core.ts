import { apiFailure } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import type { DashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import type { DashboardModuleStates } from "@/core/config/dashboard-module-keys";
import type { DashboardPermission } from "@/features/auth/domain/auth.contracts";
import { supportSettingsSchema } from "@/features/settings/settings.contracts";
import { contentPermissionEnabled } from "@/features/settings/module-availability";
import { blockedNewGrants } from "./supervisor-modules";
import { supervisorSchema } from "./supervisors.contracts";

/** Fresh server-side checks reject new dormant grants without removing stored ones. */
export async function verifyContentGrants(
  request: Request,
  client: ServerApiClient,
  token: string | undefined,
  flags: DashboardModuleFlags,
  supervisorId?: string,
) {
  if (!token) return;
  const input = await request
    .clone()
    .json()
    .catch(() => null);
  if (!Array.isArray(input?.dashboard_permissions)) return;
  const settings = await client.request("/admin/support/settings/update-all", {
    authorization: `Bearer ${token}`,
    responseSchema: supportSettingsSchema,
    cache: "no-store",
  });
  if (!settings.success)
    return { status: settings.error.status ?? 503, body: settings };
  let previous: readonly DashboardPermission[] = [];
  if (supervisorId) {
    if (!/^[1-9]\d*$/.test(supervisorId)) return;
    const result = await client.request(`/admin/supervisors/${supervisorId}`, {
      authorization: `Bearer ${token}`,
      responseSchema: supervisorSchema,
      cache: "no-store",
    });
    if (!result.success)
      return { status: result.error.status ?? 503, body: result };
    previous = result.data.dashboard_permissions;
  }
  const blocked = input.dashboard_permissions.some(
    (permission: DashboardPermission) =>
      typeof permission === "string" &&
      !previous.includes(permission) &&
      // Unknown identifiers remain the ordinary schema/Backend validator's responsibility.
      Object.hasOwn(supportPermissionMetadata, permission) &&
      !contentPermissionEnabled(permission, flags, settings.data),
  );
  if (blocked)
    return {
      status: 422,
      body: apiFailure("VALIDATION_FAILED", {
        status: 422,
        message: "تغيّرت حالة الوحدات. راجع الصلاحيات المفعّلة قبل الحفظ.",
        fieldErrors: {
          dashboard_permissions: ["لا يمكن منح صلاحية جديدة لوحدة غير مفعّلة."],
        },
      }),
    };
}
import { dashboardModuleByPermission as supportPermissionMetadata } from "@/core/authorization/dashboard-modules";

/**
 * For every deployment: a supervisor can be given a module only while the
 * developer has it switched on. Grants already stored for a module that was
 * switched off later are kept untouched (they simply do nothing).
 */
export async function verifyModuleGrants(
  request: Request,
  client: ServerApiClient,
  token: string | undefined,
  states: DashboardModuleStates,
  supervisorId?: string,
) {
  if (!token) return;
  const input = await request
    .clone()
    .json()
    .catch(() => null);
  if (!Array.isArray(input?.dashboard_permissions)) return;
  let previous: readonly DashboardPermission[] = [];
  if (supervisorId) {
    if (!/^[1-9]\d*$/.test(supervisorId)) return;
    const result = await client.request(`/admin/supervisors/${supervisorId}`, {
      authorization: `Bearer ${token}`,
      responseSchema: supervisorSchema,
      cache: "no-store",
    });
    if (!result.success)
      return { status: result.error.status ?? 503, body: result };
    previous = result.data.dashboard_permissions;
  }
  const blocked = blockedNewGrants(
    input.dashboard_permissions.filter(
      (permission: unknown): permission is DashboardPermission =>
        typeof permission === "string",
    ),
    previous,
    states,
  );
  if (blocked.length === 0) return;
  return {
    status: 422,
    body: apiFailure("VALIDATION_FAILED", {
      status: 422,
      message:
        "لا يمكن منح وحدة غير مفعّلة. حدّث الصفحة ثم اختر من الوحدات المفعّلة.",
      fieldErrors: {
        dashboard_permissions: ["لا يمكن منح صلاحية جديدة لوحدة غير مفعّلة."],
      },
    }),
  };
}
