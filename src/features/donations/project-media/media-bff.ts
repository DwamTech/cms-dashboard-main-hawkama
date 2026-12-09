import { z } from "zod";
import { apiFailure } from "@/core/api/api-response";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { loadServerAuthState } from "@/server/dal/server-auth-state.core";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import type { GalleryMediaRepository } from "@/features/gallery-media/infrastructure/gallery-media.repository";
import { ProjectMediaRepository, completeGallery } from "./media.repository";
import {
  attachSchema,
  reorderSchema,
  approvedType,
  projectImages,
  validImageOrder,
  type AttachInput,
  type ReorderInput,
} from "./media.contracts";
export type MediaDependencies = {
  galleryEnabled: boolean;
  token: string | undefined;
  auth: { getCurrentAdmin(token: string): Promise<AdminSummary> } | undefined;
  repository: ProjectMediaRepository;
  gallery: GalleryMediaRepository;
};
export type MediaOperation = "attach" | "cover" | "reorder" | "detach";
const headers = { "Cache-Control": "no-store" };
const fail = (status: number, message?: string) =>
  Response.json(
    apiFailure(
      status === 403
        ? "AUTH_FORBIDDEN"
        : status === 401
          ? "AUTH_SESSION_EXPIRED"
          : status === 422
            ? "VALIDATION_FAILED"
            : status === 502
              ? "INVALID_BACKEND_RESPONSE"
              : "UNKNOWN_ERROR",
      { status, ...(message ? { message } : {}) },
    ),
    { status, headers },
  );
export async function mediaBff(
  request: Request,
  operation: MediaOperation,
  deps: MediaDependencies,
  projectId: string,
  mediaId?: string,
) {
  if (!isSameOriginMutation(request)) return fail(403);
  const state = await loadServerAuthState(deps.token, deps.auth);
  if (state.status === "unauthenticated")
    return fail(state.reason === "forbidden" ? 403 : 401);
  if (state.status !== "authenticated") return fail(503);
  // A current project read is needed to validate parent, cover and image context.
  if (
    !hasDashboardPermission(state.admin, "donations.projects.manage") ||
    !hasDashboardPermission(state.admin, "donations.projects.view")
  )
    return fail(403);
  if (
    operation === "attach" &&
    (!deps.galleryEnabled ||
      !hasDashboardPermission(state.admin, "gallery.manage"))
  )
    return fail(403);
  const identifier = (value: string | undefined) =>
    !!value && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
  if (
    !identifier(projectId) ||
    ((operation === "cover" || operation === "detach") && !identifier(mediaId))
  )
    return fail(404);
  let body: unknown = {};
  if (operation === "detach" && request.body && (await request.text()).trim())
    return fail(422);
  if (operation !== "detach") {
    try {
      body = await request.json();
    } catch {
      return fail(400);
    }
  }
  const schema: z.ZodType =
    operation === "attach"
      ? attachSchema
      : operation === "reorder"
        ? reorderSchema
        : z.strictObject({});
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return Response.json(
      apiFailure("VALIDATION_FAILED", {
        status: 422,
        fieldErrors: Object.fromEntries(
          Object.entries(parsed.error.flatten().fieldErrors).filter(
            ([, value]) => value !== undefined,
          ),
        ) as Record<string, string[]>,
      }),
      { status: 422, headers },
    );
  const snapshot = await deps.repository.snapshot(projectId, deps.token!);
  if (!snapshot.success)
    return Response.json(snapshot, {
      status: snapshot.error.status ?? 503,
      headers,
    });
  const current = snapshot.data.data,
    images = projectImages(current),
    attachments = [...images, ...current.videos];
  if (String(current.id) !== projectId) return fail(502);
  if (
    operation === "cover" &&
    !images.some((item) => String(item.id) === mediaId && item.type === "image")
  )
    return fail(422, "الصورة ليست من صور هذا المشروع.");
  if (
    operation === "detach" &&
    !attachments.some((item) => String(item.id) === mediaId)
  )
    return fail(422, "الوسيط ليس من مرفقات هذا المشروع. حدّث الصفحة.");
  if (
    operation === "reorder" &&
    !validImageOrder(current, parsed.data as ReorderInput)
  )
    return fail(
      422,
      "تغيرت صور المشروع أو صورته الرئيسية. حدّث الصفحة وأعد ترتيب صور المعرض فقط.",
    );
  if (operation === "attach") {
    const input = parsed.data as AttachInput,
      catalog = await completeGallery(deps.gallery, deps.token!);
    if (!catalog.success)
      return Response.json(catalog, {
        status: catalog.error.status ?? 503,
        headers,
      });
    const selected = catalog.data.find(
      (item) => item.id === input.gallery_media_id,
    );
    if (
      !selected ||
      selected.type !== (input.role === "video" ? "video" : "image") ||
      !approvedType(selected.type, selected.mime_type)
    )
      return fail(422, "اختر ملفاً متاحاً بنوع مدعوم من معرض الوسائط.");
  }
  const result =
    operation === "attach"
      ? await deps.repository.attach(
          projectId,
          parsed.data as AttachInput,
          deps.token!,
        )
      : operation === "cover"
        ? await deps.repository.cover(projectId, mediaId!, deps.token!)
        : operation === "reorder"
          ? await deps.repository.reorder(
              projectId,
              parsed.data as ReorderInput,
              deps.token!,
            )
          : await deps.repository.detach(projectId, mediaId!, deps.token!);
  if (!result.success)
    return Response.json(result, {
      status: result.error.status ?? 503,
      headers,
    });
  if (operation === "detach")
    return new Response(null, { status: 204, headers });
  if (operation === "reorder") {
    const data = (
        result.data as { data: import("./media.contracts").Attachment[] }
      ).data,
      input = parsed.data as ReorderInput;
    if (
      data.length !== input.items.length ||
      new Set(data.map((item) => item.id)).size !== data.length ||
      data.some(
        (item) =>
          item.type !== "image" ||
          input.items.find((i) => i.id === item.id)?.sort_order !==
            item.sort_order,
      )
    )
      return fail(502);
  } else {
    const data = (
      result.data as { data: import("./media.contracts").Attachment }
    ).data;
    if (
      !approvedType(data.type, data.mime_type) ||
      (operation === "cover" &&
        (String(data.id) !== mediaId ||
          data.type !== "image" ||
          data.sort_order !== 0)) ||
      (operation === "attach" &&
        (data.type !==
          ((parsed.data as AttachInput).role === "video" ? "video" : "image") ||
          ((parsed.data as AttachInput).role === "cover" &&
            data.sort_order !== 0)))
    )
      return fail(502);
  }
  return Response.json(result, {
    status: operation === "attach" ? 201 : 200,
    headers,
  });
}
