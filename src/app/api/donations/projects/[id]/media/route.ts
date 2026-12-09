import { projectMediaRoute } from "@/features/donations/project-media/media.server";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return projectMediaRoute(request, "attach", (await params).id);
}
