import "server-only";

import type { ServerApiClient } from "@/core/api/server-api-client";
import { serverApiClient } from "@/core/api/server-api-client";
import type { ZodType } from "zod";

/** Server-only Tourism namespace. Future BFF handlers supply the session token. */
export function createTourismAdminApi(client: ServerApiClient = serverApiClient) {
  return {
    request<T>(
      path: string,
      token: string,
      responseSchema: ZodType<T>,
      init: Omit<Parameters<ServerApiClient["request"]>[1], "authorization" | "responseSchema"> = {},
    ) {
      return client.request(`/admin/tourism/${path.replace(/^\/+/, "")}`, {
        ...init,
        authorization: `Bearer ${token}`,
        responseSchema,
        cache: "no-store",
      });
    },
    get<T>(path: string, token: string, responseSchema: ZodType<T>) {
      return this.request(path, token, responseSchema);
    },
  };
}

export const tourismAdminApi = createTourismAdminApi();
