import { serverApiClient } from "@/core/api/server-api-client";
import {
  createSubjectIndex,
  listSubjectIndexes,
  toSubjectIndexesHttpResponse,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.core";
import {
  unavailableSubjectIndexesResponse,
  unsafeSubjectIndexesMutationResponse,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  return toSubjectIndexesHttpResponse(
    await listSubjectIndexes(
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}

export async function POST(request: Request): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const unsafe = unsafeSubjectIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  return toSubjectIndexesHttpResponse(
    await createSubjectIndex(
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}
