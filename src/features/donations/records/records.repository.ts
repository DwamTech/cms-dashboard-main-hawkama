import "server-only";
import {
  serverApiClient,
  type ServerApiClient,
} from "@/core/api/server-api-client";
import { apiFailure } from "@/core/api/api-response";
import {
  recordLocator,
  recordResource,
  recordsPage,
  recordQuerySchema,
  type RecordQuery,
  safeDonorLocator,
} from "./records.contracts";

export class RecordsRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}
  private options(token: string) {
    return {
      method: "GET" as const,
      expectedStatus: 200,
      authorization: `Bearer ${token}`,
      cache: "no-store" as const,
    };
  }
  list(query: RecordQuery, token: string) {
    const safe = recordQuerySchema.safeParse(query);
    if (!safe.success)
      return Promise.resolve(apiFailure("UNKNOWN_ERROR", { status: 422 }));
    return this.client.request("/admin/donations", {
      ...this.options(token),
      query: safe.data,
      responseSchema: recordsPage,
    });
  }
  detail(id: string, token: string) {
    if (!recordLocator.safeParse(id).success)
      return Promise.resolve(apiFailure("UNKNOWN_ERROR", { status: 404 }));
    return this.client.request(`/admin/donations/${id}`, {
      ...this.options(token),
      responseSchema: recordResource.refine((value) => value.data.id === id),
    });
  }
  scoped(donorId: string, id: string, token: string) {
    if (!safeDonorLocator(donorId) || !recordLocator.safeParse(id).success)
      return Promise.resolve(apiFailure("UNKNOWN_ERROR", { status: 404 }));
    return this.client.request(`/admin/donors/${donorId}/contributions/${id}`, {
      ...this.options(token),
      responseSchema: recordResource.refine(
        (value) => value.data.id === id && value.data.donor_id === donorId,
      ),
    });
  }
}
