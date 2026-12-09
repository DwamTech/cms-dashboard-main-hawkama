import { uploadVisual } from "@/features/visuals/visual-upload-bff";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return uploadVisual(request, (await context.params).id);
}
