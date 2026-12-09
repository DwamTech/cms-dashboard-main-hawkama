import { serverApiClient } from "@/core/api/server-api-client";
import {
  deleteLibraryIndexSubmissionBff,
  toLibraryIndexesHttpResponse,
} from "@/features/library-indexes/application/library-indexes-bff.core";
import {
  unavailableLibraryIndexesResponse,
  unsafeLibraryIndexesMutationResponse,
} from "@/features/library-indexes/application/library-indexes-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ type: string; id: string }> },
): Promise<Response> {
  const unavailable = unavailableLibraryIndexesResponse();
  if (unavailable) return unavailable;
  const unsafe = unsafeLibraryIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  const { type, id } = await context.params;

  return toLibraryIndexesHttpResponse(
    await deleteLibraryIndexSubmissionBff(
      type,
      id,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}
