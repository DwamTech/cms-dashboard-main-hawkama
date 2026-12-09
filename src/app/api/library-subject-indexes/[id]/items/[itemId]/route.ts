import { serverApiClient } from "@/core/api/server-api-client";
import {
  deleteSubjectIndexItem,
  getSubjectIndexItem,
  toSubjectIndexesHttpResponse,
  updateSubjectIndexItem,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.core";
import {
  unavailableSubjectIndexesResponse,
  libraryIndexTypeFromRequest,
  unsafeSubjectIndexesMutationResponse,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string; itemId: string }> };

export async function GET(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const { id, itemId } = await context.params;
  return toSubjectIndexesHttpResponse(
    await getSubjectIndexItem(
      id,
      itemId,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      libraryIndexTypeFromRequest(request),
    ),
  );
}

export async function PATCH(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const unsafe = unsafeSubjectIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  const { id, itemId } = await context.params;
  return toSubjectIndexesHttpResponse(
    await updateSubjectIndexItem(
      id,
      itemId,
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      libraryIndexTypeFromRequest(request),
    ),
  );
}

export async function DELETE(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const unsafe = unsafeSubjectIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  const { id, itemId } = await context.params;
  return toSubjectIndexesHttpResponse(
    await deleteSubjectIndexItem(
      id,
      itemId,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      libraryIndexTypeFromRequest(request),
    ),
  );
}
