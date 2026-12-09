import { projectRoute } from "@/features/donations/projects/projects.server";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  return projectRoute(request, "detail", (await context.params).id);
}
export async function PATCH(request: Request, context: Context) {
  return projectRoute(request, "update", (await context.params).id);
}
