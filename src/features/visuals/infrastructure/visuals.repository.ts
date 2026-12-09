import "server-only";

import type {
  ApiResponse,
  ServerApiClient,
} from "@/core/api/server-api-client";
import { serverApiClient } from "@/core/api/server-api-client";

import type {
  VisualDetail,
  VisualListQuery,
  VisualPaginator,
} from "../domain/visuals.contracts";
import {
  visualPaginatorSchema,
  visualSchema,
  visualSectionSchema,
} from "../domain/visuals.schemas";
import { compactVisualQuery } from "../domain/visuals.request";

export class VisualsRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}

  list(query: VisualListQuery = {}): Promise<ApiResponse<VisualPaginator>> {
    return this.client.request("/visuals", {
      method: "GET",
      query: compactVisualQuery(query),
      responseSchema: visualPaginatorSchema,
      cache: "no-store",
    });
  }

  sections() {
    return this.client.request("/sections", {
      method: "GET",
      query: { module: "visuals" },
      responseSchema: visualSectionSchema.array(),
      cache: "no-store",
    });
  }

  detail(id: string): Promise<ApiResponse<VisualDetail>> {
    return this.client.request(`/visuals/${encodeURIComponent(id)}`, {
      method: "GET",
      responseSchema: visualSchema,
      cache: "no-store",
    });
  }

  remove(id: string, token: string): Promise<ApiResponse<unknown>> {
    return this.client.request(`/visuals/${encodeURIComponent(id)}`, {
      method: "DELETE",
      authorization: `Bearer ${token}`,
    });
  }
}
