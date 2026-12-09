import "server-only";
import { notFound } from "next/navigation";
import { serverEnv } from "@/core/env/server";
export const touristMeccaEnabled = serverEnv.TOURISTMECCA_ENABLED && serverEnv.BINQASIM_SUPPORT_DEPLOYMENT !== "binqasim";
export function requireTouristMecca(): void { if (!touristMeccaEnabled) notFound(); }
export function touristMeccaRoute<Args extends unknown[]>(handler: (...args: Args) => Response | Promise<Response>): (...args: Args) => Response | Promise<Response> {
  return (...args: Args) => touristMeccaEnabled ? handler(...args) : new Response(null, { status: 404 });
}
