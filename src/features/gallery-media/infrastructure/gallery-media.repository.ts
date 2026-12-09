import "server-only";
import type {
  ApiResponse,
  ServerApiClient,
} from "@/core/api/server-api-client";
import { serverApiClient } from "@/core/api/server-api-client";
import type {
  GalleryMediaListQuery,
  GalleryMediaPaginator,
} from "../domain/gallery-media.contracts";
import {
  galleryMediaPaginatorSchema,
  galleryMediaUploadSchema,
} from "../domain/gallery-media.schemas";
import { compactGalleryMediaQuery } from "./gallery-media.query";

export class GalleryMediaRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}
  list(
    query: GalleryMediaListQuery = {},
    token?: string,
  ): Promise<ApiResponse<GalleryMediaPaginator>> {
    return this.client.request("/admin/gallery-media", {
      method: "GET",
      query: compactGalleryMediaQuery(query),
      responseSchema: galleryMediaPaginatorSchema,
      cache: "no-store",
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    });
  }
  upload(file: File, token: string, published: boolean) {
    const body = new FormData();
    body.append("files[]", file);
    body.append("is_published", published ? "1" : "0");
    return this.client.request("/admin/gallery-media", {
      method: "POST",
      body,
      authorization: `Bearer ${token}`,
      responseSchema: galleryMediaUploadSchema,
    });
  }
  updatePublication(id: number, token: string, published: boolean) {
    return this.client.request(
      `/admin/gallery-media/${encodeURIComponent(String(id))}/publication`,
      {
        method: "PATCH",
        body: { is_published: published },
        authorization: `Bearer ${token}`,
      },
    );
  }
  remove(id: number, token: string) {
    return this.client.request(
      `/admin/gallery-media/${encodeURIComponent(String(id))}`,
      { method: "DELETE", authorization: `Bearer ${token}` },
    );
  }
  updatePhoto(id: number, token: string, body: Record<string, string | number | boolean | null>) {
    return this.client.request("/admin/gallery-media/" + encodeURIComponent(String(id)) + "/photo", {
      method: "PATCH",
      body,
      authorization: "Bearer " + token,
      cache: "no-store",
    });
  }

  updateLink(id: number, link: string | null, token: string) {
    return this.client.request(
      `/admin/gallery-media/${encodeURIComponent(String(id))}`,
      {
        method: "PATCH",
        body: { link },
        authorization: `Bearer ${token}`,
      },
    );
  }
}
