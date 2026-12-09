import "server-only";
import { cookies } from "next/headers";
import { apiFailure } from "@/core/api/api-response";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import type { ProjectQuery } from "../domain/donations.contracts";
import { DonationsRepository } from "../infrastructure/donations.repository";

export function createDonationsReadService(
  repository: DonationsRepository,
  getToken: () => Promise<string | undefined>,
) {
  return {
    async summary() {
      const token = await getToken();
      return token
        ? repository.summary(token)
        : apiFailure("AUTH_SESSION_EXPIRED", { status: 401 });
    },
    async projects(query: ProjectQuery) {
      const token = await getToken();
      return token
        ? repository.list(query, token)
        : apiFailure("AUTH_SESSION_EXPIRED", { status: 401 });
    },
  };
}
export const donationsReadService = createDonationsReadService(
  new DonationsRepository(),
  async () => (await cookies()).get(sessionCookieName)?.value,
);
