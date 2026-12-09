import "server-only";

import { cookies } from "next/headers";

import { serverApiClient } from "@/core/api/server-api-client";
import { sessionCookieName } from "@/server/cookies/session-cookie";

import { insightsSchema, type Insights } from "./insights.contracts";
import type { ReportQuery } from "./period";

export async function getInsights(
  query: ReportQuery,
): Promise<{ ok: true; data: Insights } | { ok: false; status: number }> {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return { ok: false, status: 401 };
  const result = await serverApiClient.request("/admin/insights", {
    authorization: `Bearer ${token}`,
    query: {
      date_from: query.from,
      date_to: query.to,
      compare: query.compare ? "1" : "0",
    },
    responseSchema: insightsSchema,
    cache: "no-store",
  });
  return result.success
    ? { ok: true, data: result.data.data }
    : { ok: false, status: result.error.status ?? 503 };
}
