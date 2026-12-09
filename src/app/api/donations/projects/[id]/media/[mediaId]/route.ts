import { projectMediaRoute } from "@/features/donations/project-media/media.server";
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; mediaId: string }> },
) {
  const { id, mediaId } = await params;
  return projectMediaRoute(request, "detach", id, mediaId);
}
