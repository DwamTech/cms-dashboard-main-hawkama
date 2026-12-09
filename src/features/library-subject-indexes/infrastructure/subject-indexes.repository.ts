import "server-only";

import { serverApiClient } from "@/core/api/server-api-client";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import type {
  SubjectIndexItemsQuery,
  SubjectIndexesQuery,
  LibraryIndexType,
} from "../domain/subject-indexes.contracts";
import {
  subjectIndexDetailResponseSchema,
  subjectIndexItemDetailResponseSchema,
  subjectIndexItemsPageSchema,
  subjectIndexesPageSchema,
} from "../domain/subject-indexes.schemas";

export class SubjectIndexesRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}

  private auth(token: string) {
    return { authorization: `Bearer ${token}` };
  }

  list(query: SubjectIndexesQuery, token: string) {
    return this.client.request("/admin/library-subject-indexes", {
      query,
      responseSchema: subjectIndexesPageSchema,
      cache: "no-store",
      ...this.auth(token),
    });
  }

  detail(id: string, token: string, type: LibraryIndexType = "subject_index") {
    return this.client.request(`/admin/library-subject-indexes/${id}`, {
      query: { type },
      responseSchema: subjectIndexDetailResponseSchema,
      cache: "no-store",
      ...this.auth(token),
    });
  }

  listItems(id: string, query: SubjectIndexItemsQuery, token: string) {
    return this.client.request(`/admin/library-subject-indexes/${id}/items`, {
      query,
      responseSchema: subjectIndexItemsPageSchema,
      cache: "no-store",
      ...this.auth(token),
    });
  }

  detailItem(subjectIndexId: string, itemId: string, token: string, type: LibraryIndexType = "subject_index") {
    return this.client.request(
      `/admin/library-subject-indexes/${subjectIndexId}/items/${itemId}`,
      {
        query: { type },
        responseSchema: subjectIndexItemDetailResponseSchema,
        cache: "no-store",
        ...this.auth(token),
      },
    );
  }
}
