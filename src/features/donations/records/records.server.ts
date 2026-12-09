import "server-only";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import type { ApiResponse } from "@/core/api/api-response";
import { DonorsRepository } from "../donors/donors.repository";
import { RecordsRepository } from "./records.repository";
import {
  parseRecordQuery,
  recordLocator,
  safeDonorLocator,
  type RawRecordQuery,
} from "./records.contracts";
const repository = new RecordsRepository();
async function token() {
  const value = (await cookies()).get(sessionCookieName)?.value;
  if (!value) redirect("/login");
  return value;
}
function checked<T>(result: ApiResponse<T>) {
  if (!result.success) {
    if (result.error.status === 401 || result.error.authenticationInvalid)
      redirect("/login");
    if (result.error.status === 403) redirect("/dashboard/no-access");
    if (result.error.status === 404) notFound();
  }
  return result;
}
export async function readRecords(raw: RawRecordQuery) {
  await requireDashboardPermission("donations.donations.view");
  const filter = parseRecordQuery(raw);
  if (filter.invalid) return { filter };
  return {
    filter,
    result: checked(await repository.list(filter.query, await token())),
  };
}
export async function readRecord(id: string) {
  const actor = await requireDashboardPermission("donations.donations.view");
  if (!recordLocator.safeParse(id).success) notFound();
  return { actor, result: checked(await repository.detail(id, await token())) };
}
export async function readScopedRecord(donorId: string, id: string) {
  const actor = await requireDashboardPermission("donations.donors.view");
  await requireDashboardPermission("donations.donations.view");
  if (!safeDonorLocator(donorId) || !recordLocator.safeParse(id).success)
    notFound();
  const session = await token();
  const donor = checked(await new DonorsRepository().detail(donorId, session));
  return {
    actor,
    donor,
    result: donor.success
      ? checked(await repository.scoped(donorId, id, session))
      : undefined,
  };
}
