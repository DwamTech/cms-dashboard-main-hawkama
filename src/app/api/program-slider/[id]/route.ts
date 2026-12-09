import { touristMeccaRoute } from "@/features/website/deployment";
import { programSliderRequest } from "@/features/program-slider/bff";
type Context = { params: Promise<{ id: string }> };
export const PATCH = touristMeccaRoute(async (request: Request, context: Context) =>
  programSliderRequest(request, (await context.params).id));
export const DELETE = touristMeccaRoute(async (request: Request, context: Context) =>
  programSliderRequest(request, (await context.params).id));
