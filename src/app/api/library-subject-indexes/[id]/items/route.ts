import { serverApiClient } from "@/core/api/server-api-client";
import {
  createSubjectIndexItem,
  listSubjectIndexItems,
  toSubjectIndexesHttpResponse,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.core";
import {
  unavailableSubjectIndexesResponse,
  libraryIndexTypeFromRequest,
  unsafeSubjectIndexesMutationResponse,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  return toSubjectIndexesHttpResponse(
    await listSubjectIndexItems(
      (await context.params).id,
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}

export async function POST(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const unsafe = unsafeSubjectIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  return toSubjectIndexesHttpResponse(
    await createSubjectIndexItem(
      (await context.params).id,
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      libraryIndexTypeFromRequest(request),
    ),
  );
}
