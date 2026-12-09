"use client";
import {
  attachmentResource,
  attachmentCollection,
  type AttachInput,
  type ReorderInput,
} from "./media.contracts";
import { ProjectClientError } from "../projects/projects.client";
export async function mediaMutation(
  project: number,
  operation: "attach" | "cover" | "reorder" | "detach",
  input?: AttachInput | ReorderInput,
  id?: number,
) {
  const suffix =
    operation === "attach"
      ? ""
      : operation === "reorder"
        ? "/reorder"
        : `/${id}${operation === "cover" ? "/cover" : ""}`;
  let response: Response;
  try {
    response = await fetch(
      `/api/donations/projects/${project}/media${suffix}`,
      {
        method:
          operation === "attach"
            ? "POST"
            : operation === "detach"
              ? "DELETE"
              : "PUT",
        credentials: "same-origin",
        cache: "no-store",
        ...(operation === "detach"
          ? {}
          : {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(input ?? {}),
            }),
      },
    );
  } catch {
    throw new ProjectClientError(503);
  }
  if (operation === "detach" && response.status === 204) return;
  const payload = await response.json().catch(() => undefined);
  if (!response.ok || payload?.success !== true)
    throw new ProjectClientError(response.status, payload?.error?.fieldErrors);
  if (
    response.status !== (operation === "attach" ? 201 : 200) ||
    operation === "detach" ||
    !(
      operation === "reorder" ? attachmentCollection : attachmentResource
    ).safeParse(payload.data).success
  )
    throw new ProjectClientError(502);
}
