import { touristMeccaRoute } from "@/features/website/deployment";
import { websiteRequest } from "@/features/website/website-bff";
export const POST = touristMeccaRoute((request: Request) => websiteRequest(request, true));
