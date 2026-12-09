"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { dashboardCopy } from "@/core/config/dashboard-copy";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { sessionCookieName } from "@/server/cookies/session-cookie";

import type { VisualMutationResult } from "../domain/visuals.contracts";
import { VisualsRepository } from "../infrastructure/visuals.repository";

const repository = new VisualsRepository();

function failedMutation(
  message: string,
  fieldErrors?: Record<string, string[]>,
): VisualMutationResult {
  return fieldErrors === undefined
    ? { success: false, message }
    : { success: false, message, fieldErrors };
}

async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(sessionCookieName)?.value;
}

async function requireVisualsMutationAccess(): Promise<string | undefined> {
  await requireDashboardPermission("visuals.manage");
  return sessionToken();
}

export async function deleteVisualAction(
  id: string,
): Promise<VisualMutationResult> {
  const token = await requireVisualsMutationAccess();
  if (token === undefined)
    return failedMutation("انتهت الجلسة. سجّل الدخول مرة أخرى.");
  const result = await repository.remove(id, token);
  if (!result.success) return failedMutation(
    "تعذّر حفظ المرئية. تحقق من البيانات وحاول مرة أخرى.",
    result.error.fieldErrors,
  );
  revalidatePath("/dashboard/visuals");
  return {
    success: true,
    message: `تم حذف ${dashboardCopy.modules.visuals.singular} بنجاح.`,
  };
}
