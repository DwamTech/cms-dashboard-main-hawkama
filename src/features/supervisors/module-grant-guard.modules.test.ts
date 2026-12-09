import { describe, expect, it, vi } from "vitest";

import { apiFailure, apiSuccess } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  allModulesOn,
  type DashboardModuleStates,
} from "@/core/config/dashboard-module-keys";
import { verifyModuleGrants } from "./module-grant-guard.core";

const off = (...keys: string[]) =>
  ({
    ...allModulesOn,
    ...Object.fromEntries(keys.map((key) => [key, false])),
  }) as DashboardModuleStates;

const request = (permissions: unknown, id?: string) =>
  new Request(`http://local/api/supervisors${id ? `/${id}` : ""}`, {
    method: id ? "PATCH" : "POST",
    body: JSON.stringify({ dashboard_permissions: permissions }),
  });
const stored = (permissions: string[]) =>
  ({
    request: vi.fn().mockResolvedValue(
      apiSuccess({
        id: 2,
        name: "S",
        email: "s@example.test",
        role: "editor",
        is_active: true,
        dashboard_permissions: permissions,
      }),
    ),
  }) as unknown as ServerApiClient;

describe("the server refuses new grants for modules that are switched off (every deployment)", () => {
  it("rejects a new supervisor holding a switched-off module", async () => {
    const result = await verifyModuleGrants(
      request(["dashboard.view", "comments.manage"]),
      { request: vi.fn() } as unknown as ServerApiClient,
      "token",
      off("comments"),
    );
    expect(result?.status).toBe(422);
    expect(JSON.stringify(result?.body)).toContain("وحدة غير مفعّلة");
  });

  it("accepts the same grants while the module is on", async () => {
    expect(
      await verifyModuleGrants(
        request(["dashboard.view", "comments.manage"]),
        { request: vi.fn() } as unknown as ServerApiClient,
        "token",
        allModulesOn,
      ),
    ).toBeUndefined();
  });

  it("rejects a whole bundle of a switched-off module, not only its primary permission", async () => {
    const result = await verifyModuleGrants(
      request(["pages.view", "pages.publish"]),
      { request: vi.fn() } as unknown as ServerApiClient,
      "token",
      off("pages"),
    );
    expect(result?.status).toBe(422);
  });

  it("keeps stored grants of a module switched off later, and still blocks newly added ones", async () => {
    const client = stored(["dashboard.view", "comments.manage"]);
    expect(
      await verifyModuleGrants(
        request(["dashboard.view", "comments.manage"], "2"),
        client,
        "token",
        off("comments"),
        "2",
      ),
    ).toBeUndefined();
    expect(
      (
        await verifyModuleGrants(
          request(["dashboard.view", "comments.manage", "pages.view"], "2"),
          stored(["dashboard.view", "comments.manage"]),
          "token",
          off("comments", "pages"),
          "2",
        )
      )?.status,
    ).toBe(422);
  });

  it("does not interfere with edits that carry no permissions, or without a session", async () => {
    const client = { request: vi.fn() } as unknown as ServerApiClient;
    expect(
      await verifyModuleGrants(
        new Request("http://local/api/supervisors/2", {
          method: "PATCH",
          body: JSON.stringify({ name: "Only a name" }),
        }),
        client,
        "token",
        off("comments"),
        "2",
      ),
    ).toBeUndefined();
    expect(
      await verifyModuleGrants(
        request(["comments.manage"]),
        client,
        undefined,
        off("comments"),
      ),
    ).toBeUndefined();
    expect(client.request).not.toHaveBeenCalled();
  });

  it("passes the backend's own refusal through when the stored account cannot be read", async () => {
    const client = {
      request: vi
        .fn()
        .mockResolvedValue(apiFailure("AUTH_FORBIDDEN", { status: 403 })),
    } as unknown as ServerApiClient;
    const result = await verifyModuleGrants(
      request(["articles.manage"], "2"),
      client,
      "token",
      allModulesOn,
      "2",
    );
    expect(result?.status).toBe(403);
  });
});
