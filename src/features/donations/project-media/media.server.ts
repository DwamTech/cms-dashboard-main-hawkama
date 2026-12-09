import "server-only";
import { serverEnv } from "@/core/env/server";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { cookies } from "next/headers";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { getAuthBffRuntime } from "@/server/auth-bff/runtime";
import { isDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { GalleryMediaRepository } from "@/features/gallery-media/infrastructure/gallery-media.repository";
import { readProject } from "../projects/projects.server";
import {
  mediaSnapshotSchema,
  mediaPreviewUrl,
  type MediaSnapshot,
} from "./media.contracts";
import {
  ProjectMediaRepository,
  completeGallery,
  galleryPresentation,
} from "./media.repository";
import { mediaBff, type MediaOperation } from "./media-bff";
const gallery = new GalleryMediaRepository(),
  repository = new ProjectMediaRepository();
export const mediaBackendOrigin = serverEnv.BACKEND_API_URL
  ? new URL(serverEnv.BACKEND_API_URL).origin
  : undefined;
export function safeSnapshot(project: MediaSnapshot) {
  const safe = (item: NonNullable<MediaSnapshot["cover_image"]>) => ({
    ...item,
    url: mediaPreviewUrl(item, mediaBackendOrigin),
  });
  return {
    ...project,
    cover_image: project.cover_image ? safe(project.cover_image) : null,
    gallery_images: project.gallery_images.map(safe),
    videos: project.videos.map(safe),
  };
}
export async function readProjectMedia(id: string) {
  const { actor, result } = await readProject(id);
  const canManage = hasDashboardPermission(actor, "donations.projects.manage"),
    canSelect =
      canManage &&
      hasDashboardPermission(actor, "gallery.manage") &&
      isDashboardModuleEnabled("galleryMedia");
  let catalog: Awaited<ReturnType<typeof completeGallery>> | undefined;
  if (result.success && canSelect)
    catalog = await completeGallery(
      gallery,
      (await cookies()).get(sessionCookieName)!.value,
    );
  return {
    result,
    canManage,
    canSelect,
    initial: result.success
      ? safeSnapshot(mediaSnapshotSchema.parse(result.data.data))
      : null,
    choices: catalog?.success
      ? galleryPresentation(catalog.data, mediaBackendOrigin)
      : [],
    catalogAvailable: catalog?.success === true,
  };
}
export async function projectMediaRoute(
  request: Request,
  operation: MediaOperation,
  id: string,
  attachmentId?: string,
) {
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    token = undefined;
  }
  const runtime = getAuthBffRuntime();
  return mediaBff(
    request,
    operation,
    {
      token,
      galleryEnabled: isDashboardModuleEnabled("galleryMedia"),
      auth: runtime.ok ? runtime.dependencies.authRepository : undefined,
      repository,
      gallery,
    },
    id,
    attachmentId,
  );
}
