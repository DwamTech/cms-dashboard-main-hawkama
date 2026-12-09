import "server-only";
import {
  serverApiClient,
  type ServerApiClient,
} from "@/core/api/server-api-client";
import {
  donorPageSchema,
  donorResourceSchema,
  contributionPageSchema,
  donorQuery,
  donorIdentifier,
  type DonorQuery,
  type PageQuery,
} from "./donors.contracts";
import { apiFailure } from "@/core/api/api-response";
export class DonorsRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}
  private options(token: string) {
    return {
      method: "GET" as const,
      expectedStatus: 200,
      authorization: `Bearer ${token}`,
      cache: "no-store" as const,
    };
  }
  list(query: DonorQuery, token: string) {
    return this.client.request("/admin/donors", {
      ...this.options(token),
      query: this.query(query),
      responseSchema: donorPageSchema,
    });
  }
  detail(id: string, token: string) {
    if (!donorIdentifier(id))
      return Promise.resolve(apiFailure("UNKNOWN_ERROR", { status: 404 }));
    return this.client.request(`/admin/donors/${id}`, {
      ...this.options(token),
      responseSchema: donorResourceSchema.refine(
        (resource) => String(resource.data.id) === id,
        { message: "Unexpected donor identifier" },
      ),
    });
  }
  contributions(id: string, query: PageQuery, token: string) {
    if (!donorIdentifier(id))
      return Promise.resolve(apiFailure("UNKNOWN_ERROR", { status: 404 }));
    return this.client.request(`/admin/donors/${id}/contributions`, {
      ...this.options(token),
      query: this.query(query, true),
      responseSchema: contributionPageSchema,
    });
  }
  private query(query: DonorQuery, history = false) {
    const raw = Object.fromEntries(
      Object.entries(query).map(([key, value]) => [key, String(value)]),
    );
    return donorQuery(raw, history);
  }
}
