import { serverApiClient } from "@/core/api/server-api-client";
import { serverEnv } from "@/core/env/server";
import {
  saveGoldenVisitWordBff,
  toLibraryIndexesHttpResponse,
} from "@/features/library-indexes/application/library-indexes-bff.core";
import {
  unavailableLibraryIndexesResponse,
  unsafeLibraryIndexesMutationResponse,
} from "@/features/library-indexes/application/library-indexes-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const blocked =
    unavailableLibraryIndexesResponse() ??
    unsafeLibraryIndexesMutationResponse(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  return toLibraryIndexesHttpResponse(
    await saveGoldenVisitWordBff(
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      serverEnv.BACKEND_API_URL,
      id,
    ),
  );
}
