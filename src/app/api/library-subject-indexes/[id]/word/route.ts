import { handleIndexAttachment } from "@/features/library-subject-indexes/application/index-attachment-bff";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export const POST = (request: Request, context: Context) =>
  handleIndexAttachment(request, context, "POST", "word");
export const DELETE = (request: Request, context: Context) =>
  handleIndexAttachment(request, context, "DELETE", "word");
