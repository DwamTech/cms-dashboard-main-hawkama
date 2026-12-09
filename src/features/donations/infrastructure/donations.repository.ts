import "server-only";
import {
  serverApiClient,
  type ServerApiClient,
} from "@/core/api/server-api-client";
import {
  projectPageSchema,
  overviewSchema,
  type ProjectQuery,
} from "../domain/donations.contracts";
import { readProjectQuery } from "./donations.query";

export class DonationsRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}
  summary(token: string) {
    return this.client.request("/admin/donation-projects/summary", {
      method: "GET",
      responseSchema: overviewSchema,
      authorization: `Bearer ${token}`,
      cache: "no-store",
    });
  }
  list(query: ProjectQuery, token: string) {
    const safeQuery = readProjectQuery(
      Object.fromEntries(
        Object.entries(query).map(([key, value]) => [key, String(value)]),
      ),
    );
    return this.client.request("/admin/donation-projects", {
      method: "GET",
      query: safeQuery,
      responseSchema: projectPageSchema,
      authorization: `Bearer ${token}`,
      cache: "no-store",
    });
  }
}
