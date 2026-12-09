import { touristMeccaRoute } from "@/features/website/deployment";
import { uploadVisual } from "@/features/visuals/visual-upload-bff";
export const runtime = "nodejs";
export const POST = touristMeccaRoute((request: Request) => uploadVisual(request, undefined, true));
