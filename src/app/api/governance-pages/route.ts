import { governanceRequest } from "@/features/governance/bff";
export const runtime = "nodejs";
export const GET = (request: Request) => governanceRequest(request);
export const POST = (request: Request) => governanceRequest(request);
