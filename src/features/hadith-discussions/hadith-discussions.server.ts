import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { serverApiClient } from "@/core/api/server-api-client";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

const item = z.object({
  id: z.number().int().positive(),
  slug: z.string(),
  title: z.string(),
  classification: z.string().optional(),
  status: z.enum(["draft", "published"]),
});
const detail = item.extend({
  content: z.string().nullable(),
  pdf_url: z.string().nullable(),
  word_url: z.string().nullable().optional(),
  video_url: z.string().nullable().optional(),
});
const list = z.object({
  data: z.array(item),
  classifications: z.array(z.string()),
  current_page: z.number().int(),
  last_page: z.number().int(),
});

export type HadithDiscussion = z.infer<typeof detail>;

export type PublicationKind = "hadith-discussions" | "ijazat";

export async function discussionAuthorization(kind: PublicationKind) {
  await requireDashboardPermission(kind === "ijazat" ? "ijazat.manage" : "hadith_discussions.manage");
  await requireDashboardModuleEnabled(kind === "ijazat" ? "ijazat" : "hadithDiscussions");
  return "Bearer " + (await cookies()).get(sessionCookieName)?.value;
}

export async function listDiscussions(kind: PublicationKind, search: string, page: number) {
  return serverApiClient.request("/admin/" + kind, {
    authorization: await discussionAuthorization(kind), cache: "no-store",
    query: { search, page }, responseSchema: list,
  });
}

export async function getDiscussion(kind: PublicationKind, id: number) {
  return serverApiClient.request("/admin/" + kind + "/" + id, {
    authorization: await discussionAuthorization(kind), cache: "no-store", responseSchema: z.object({ data: detail }),
  });
}
