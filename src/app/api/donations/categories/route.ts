import { categoryRoute } from "@/features/donations/categories/categories.server";
export async function GET(request: Request) {
  return categoryRoute(request, "list");
}
export async function POST(request: Request) {
  return categoryRoute(request, "create");
}
