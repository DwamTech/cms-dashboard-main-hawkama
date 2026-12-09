import { touristMeccaRoute } from "@/features/website/deployment";
import { programSliderRequest } from "@/features/program-slider/bff";
export const GET = touristMeccaRoute((request: Request) => programSliderRequest(request));
export const POST = touristMeccaRoute((request: Request) => programSliderRequest(request));
