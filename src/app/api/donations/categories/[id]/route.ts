import { categoryRoute } from "@/features/donations/categories/categories.server";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  return categoryRoute(request, "detail", (await context.params).id);
}
export async function PATCH(request: Request, context: Context) {
  return categoryRoute(request, "update", (await context.params).id);
}
export async function DELETE(request: Request, context: Context) {
  return categoryRoute(request, "remove", (await context.params).id);
}
