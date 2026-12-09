import "server-only";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@/core/api/api-response";
import {
  serverApiClient,
  type ServerApiClient,
} from "@/core/api/server-api-client";
import { GalleryMediaRepository } from "@/features/gallery-media/infrastructure/gallery-media.repository";
import {
  attachmentResource,
  attachmentCollection,
  mediaSnapshotResource,
  mediaPreviewUrl,
  type GalleryChoice,
  type AttachInput,
  type ReorderInput,
} from "./media.contracts";
export class ProjectMediaRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}
  private options(token: string) {
    return { authorization: `Bearer ${token}`, cache: "no-store" as const };
  }
  snapshot(project: string, token: string) {
    return this.client.request(`/admin/donation-projects/${project}`, {
      ...this.options(token),
      method: "GET",
      expectedStatus: 200,
      responseSchema: mediaSnapshotResource,
    });
  }
  attach(project: string, body: AttachInput, token: string) {
    return this.client.request(`/admin/donation-projects/${project}/media`, {
      ...this.options(token),
      method: "POST",
      body,
      expectedStatus: 201,
      responseSchema: attachmentResource,
    });
  }
  cover(project: string, id: string, token: string) {
    return this.client.request(
      `/admin/donation-projects/${project}/media/${id}/cover`,
      {
        ...this.options(token),
        method: "PUT",
        body: {},
        expectedStatus: 200,
        responseSchema: attachmentResource,
      },
    );
  }
  reorder(project: string, body: ReorderInput, token: string) {
    return this.client.request(
      `/admin/donation-projects/${project}/media/reorder`,
      {
        ...this.options(token),
        method: "PUT",
        body,
        expectedStatus: 200,
        responseSchema: attachmentCollection,
      },
    );
  }
  detach(project: string, id: string, token: string) {
    return this.client.request(
      `/admin/donation-projects/${project}/media/${id}`,
      { ...this.options(token), method: "DELETE", expectedStatus: 204 },
    );
  }
}
// Reuse Gallery's authenticated repository. Validate complete raw pagination on
// top of its consumed-field schema; never serialize path/uploader/raw metadata.
export async function completeGallery(
  repository: GalleryMediaRepository,
  token: string,
) {
  const items: GalleryChoice[] = [],
    ids = new Set<number>();
  let total: number | undefined;
  for (let page = 1; page <= 1000; page++) {
    const result = await repository.list({ page, per_page: 100 }, token);
    if (!result.success) return result;
    const parsed = z
      .object({
        current_page: z.literal(page),
        last_page: z.number().int().positive(),
        per_page: z.literal(100),
        total: z.number().int().nonnegative(),
      })
      .safeParse(result.data);
    if (!parsed.success)
      return apiFailure("INVALID_BACKEND_RESPONSE", { status: 502 });
    const meta = parsed.data;
    total ??= meta.total;
    if (
      meta.total !== total ||
      meta.last_page !== Math.max(1, Math.ceil(total / 100)) ||
      result.data.data.length !==
        Math.min(100, Math.max(0, total - (page - 1) * 100))
    )
      return apiFailure("INVALID_BACKEND_RESPONSE", { status: 502 });
    for (const item of result.data.data) {
      if (!Number.isSafeInteger(item.id) || ids.has(item.id))
        return apiFailure("INVALID_BACKEND_RESPONSE", { status: 502 });
      ids.add(item.id);
      items.push({
        id: item.id,
        type: item.type,
        original_name: item.original_name,
        mime_type: item.mime_type,
        url: item.url ?? null,
      });
    }
    if (page === meta.last_page) return apiSuccess(items);
  }
  return apiFailure("INVALID_BACKEND_RESPONSE", { status: 502 });
}
export function galleryPresentation(
  items: GalleryChoice[],
  backend: string | undefined,
) {
  return items.map((item) => ({
    ...item,
    url: mediaPreviewUrl(item, backend)
      ? `/api/gallery-media/${item.id}/file`
      : null,
  }));
}
