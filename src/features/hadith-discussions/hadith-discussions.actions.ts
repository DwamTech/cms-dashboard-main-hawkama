"use server";

import { serverApiClient } from "@/core/api/server-api-client";
import { redirect } from "next/navigation";
import { publicationUploadError } from "./publication-upload";
import { discussionAuthorization, type PublicationKind } from "./hadith-discussions.server";


export async function saveHadithDiscussion(kind: PublicationKind, id: number | null, _state: string, body: FormData): Promise<string> {
  const base = "/admin/" + kind;
  const authorization = await discussionAuthorization(kind);
  const files: File[] = [];
  for (const name of ["pdf", kind === "ijazat" ? "video" : "word"]) {
    const file = body.get(name);
    if (file instanceof File && file.size === 0) body.delete(name);
    if (file instanceof File && file.size > 0) files.push(file);
  }
  const uploadError = publicationUploadError(files);
  if (uploadError) return uploadError;
  const result = await serverApiClient.request(id === null ? base : base + "/" + id, {
    method: "POST", authorization, body, cache: "no-store", timeoutMs: kind === "ijazat" ? 900_000 : 60_000,
  });
  if (!result.success) {
    return Object.values(result.error.fieldErrors ?? {}).flat().join(" ") || (kind === "ijazat" ? "تعذّر حفظ الإجازة." : "تعذّر حفظ المذاكرة.");
  }
  redirect("/dashboard/" + kind);
}

export async function archiveHadithDiscussion(kind: PublicationKind, id: number, _state: string): Promise<string> {
  const result = await serverApiClient.request("/admin/" + kind + "/" + id, {
    method: "DELETE", authorization: await discussionAuthorization(kind), cache: "no-store",
  });
  if (!result.success) return kind === "ijazat" ? "تعذّر أرشفة الإجازة." : "تعذّر أرشفة المذاكرة.";

  redirect("/dashboard/" + kind);
}
