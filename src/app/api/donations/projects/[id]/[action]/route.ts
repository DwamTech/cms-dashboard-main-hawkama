import { projectRoute } from "@/features/donations/projects/projects.server";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; action: string }> },
) {
  const params = await context.params;
  return projectRoute(request, "transition", params.id, params.action);
}
