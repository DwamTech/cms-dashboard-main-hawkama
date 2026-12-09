import { touristMeccaRoute } from "@/features/website/deployment";
import { websiteRequest } from "@/features/website/website-bff";
export const GET = touristMeccaRoute((request: Request) => websiteRequest(request));
export const PUT = touristMeccaRoute((request: Request) => websiteRequest(request));
