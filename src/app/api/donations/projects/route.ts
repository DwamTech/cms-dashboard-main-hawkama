import { projectRoute } from "@/features/donations/projects/projects.server";
export async function POST(request: Request) {
  return projectRoute(request, "create");
}
