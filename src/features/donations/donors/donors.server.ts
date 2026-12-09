import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import type { ApiResponse } from "@/core/api/api-response";
import { DonorsRepository } from "./donors.repository";
import {
  donorIdentifier,
  type DonorQuery,
  type PageQuery,
} from "./donors.contracts";
const repository = new DonorsRepository();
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
export async function readDonors(query: DonorQuery) {
  await requireDashboardPermission("donations.donors.view");
  return checked(await repository.list(query, await token()));
}
export async function readDonor(id: string) {
  const actor = await requireDashboardPermission("donations.donors.view");
  if (!donorIdentifier(id)) notFound();
  return { actor, result: checked(await repository.detail(id, await token())) };
}
export async function readDonorContributions(id: string, query: PageQuery) {
  await requireDashboardPermission("donations.donors.view");
  await requireDashboardPermission("donations.donations.view");
  if (!donorIdentifier(id)) notFound();
  const session = await token(),
    donor = checked(await repository.detail(id, session));
  // No history request after missing/invalid/unavailable donor context.
  const history = donor.success
    ? checked(await repository.contributions(id, query, session))
    : undefined;
  return { donor, history };
}
