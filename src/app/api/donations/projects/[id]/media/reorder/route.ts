import { projectMediaRoute } from "@/features/donations/project-media/media.server";
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return projectMediaRoute(request, "reorder", (await params).id);
}
