import { uploadVisual } from "@/features/visuals/visual-upload-bff";

export const runtime = "nodejs";

export function POST(request: Request) {
  return uploadVisual(request);
}
