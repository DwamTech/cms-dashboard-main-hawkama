import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  activityPageSchema,
  requestCategories,
  type RequestActivity,
  type RequestCategory,
} from "./request-activity.contracts";

/** Bounded existing list APIs enforce their own authorization; no names, contact data or messages leave this BFF. */
export async function loadRequestActivity(
  client: ServerApiClient,
  token: string,
  selected: RequestCategory[],
): Promise<RequestActivity> {
  const result: RequestActivity = { categories: {}, failed: [] };
  await Promise.all(
    requestCategories
      .filter((category) => selected.includes(category))
      .map(async (category) => {
        const support =
          category === "individual" || category === "institutional";
        const endpoint =
          category === "individual"
            ? "/admin/support-requests/individual"
            : category === "institutional"
              ? "/admin/support/institutional/requests"
              : "/admin/feedback-submissions";
        const query = {
          page: 1,
          per_page: 3,
          ...(!support ? { type: category } : {}),
        };
        const options = {
          authorization: `Bearer ${token}`,
          responseSchema: activityPageSchema,
          cache: "no-store" as const,
        };
        try {
          const [recent, fresh] = await Promise.all([
            client.request(endpoint, { ...options, query }),
            client.request(endpoint, {
              ...options,
              query: {
                ...query,
                per_page: 1,
                status: support ? "pending" : "new",
              },
            }),
          ]);
          if (!recent.success || !fresh.success) {
            const forbidden = [recent, fresh].some(
              (item) =>
                !item.success &&
                (item.error.status === 401 || item.error.status === 403),
            );
            if (!forbidden) result.failed.push(category);
            return;
          }
          result.categories[category] = {
            total: recent.data.total,
            new: fresh.data.total,
            recent: recent.data.data.slice(0, 3),
          };
        } catch {
          result.failed.push(category);
        }
      }),
  );
  return result;
}
