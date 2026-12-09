import "server-only";
import {
  serverApiClient,
  type ServerApiClient,
} from "@/core/api/server-api-client";
import {
  categorySchema,
  categoryPaginatorSchema,
  type CategoryInput,
  type CategoryPatch,
} from "./categories.contracts";
const path = "/admin/donation-project-categories";
export class CategoriesRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}
  private auth(token: string) {
    return { authorization: `Bearer ${token}`, cache: "no-store" as const };
  }
  list(query: { page?: number; per_page?: number }, token: string) {
    return this.client.request(path, {
      method: "GET",
      query,
      responseSchema: categoryPaginatorSchema,
      ...this.auth(token),
    });
  }
  detail(id: string, token: string) {
    return this.client.request(`${path}/${id}`, {
      method: "GET",
      responseSchema: categorySchema,
      ...this.auth(token),
    });
  }
  create(body: CategoryInput, token: string) {
    return this.client.request(path, {
      method: "POST",
      // Verified database defaults; sending these explicitly also makes the
      // newly-created raw Eloquent response include its nullable/default fields.
      body: {
        ...body,
        description: body.description ?? null,
        is_active: body.is_active ?? true,
      },
      responseSchema: categorySchema,
      ...this.auth(token),
    });
  }
  update(id: string, body: CategoryPatch, token: string) {
    return this.client.request(`${path}/${id}`, {
      method: "PATCH",
      body,
      responseSchema: categorySchema,
      ...this.auth(token),
    });
  }
  remove(id: string, token: string) {
    // The shared client handles 204 before JSON parsing. No response schema.
    return this.client.request(`${path}/${id}`, {
      method: "DELETE",
      ...this.auth(token),
    });
  }
}
