import "server-only";

import { cookies } from "next/headers";

import { apiFailure, apiSuccess } from "@/core/api/api-response";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import type {
  SubjectIndexItemsQuery,
  SubjectIndexesQuery,
  LibraryIndexType,
} from "../domain/subject-indexes.contracts";
import { SubjectIndexesRepository } from "../infrastructure/subject-indexes.repository";

const repository = new SubjectIndexesRepository();

async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(sessionCookieName)?.value;
}

export async function getSubjectIndexes(query: SubjectIndexesQuery) {
  const token = await sessionToken();
  if (!token) return apiFailure("AUTH_SESSION_EXPIRED", { status: 401 });
  const result = await repository.list(query, token);
  return result.success
    ? apiSuccess(result.data, result.meta?.requestId)
    : result;
}

export async function getSubjectIndex(id: string, type: LibraryIndexType = "subject_index") {
  const token = await sessionToken();
  if (!token) return apiFailure("AUTH_SESSION_EXPIRED", { status: 401 });
  const result = await repository.detail(id, token, type);
  return result.success
    ? apiSuccess(result.data, result.meta?.requestId)
    : result;
}

export async function getSubjectIndexItems(
  id: string,
  query: SubjectIndexItemsQuery,
) {
  const token = await sessionToken();
  if (!token) return apiFailure("AUTH_SESSION_EXPIRED", { status: 401 });
  const result = await repository.listItems(id, query, token);
  return result.success
    ? apiSuccess(result.data, result.meta?.requestId)
    : result;
}

export async function getSubjectIndexItem(
  subjectIndexId: string,
  itemId: string,
  type: LibraryIndexType = "subject_index",
) {
  const token = await sessionToken();
  if (!token) return apiFailure("AUTH_SESSION_EXPIRED", { status: 401 });
  const result = await repository.detailItem(subjectIndexId, itemId, token, type);
  return result.success
    ? apiSuccess(result.data, result.meta?.requestId)
    : result;
}
