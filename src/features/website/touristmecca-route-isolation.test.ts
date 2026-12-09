import { describe, expect, it, vi } from "vitest";

const profile = vi.hoisted(() => ({
  TOURISTMECCA_ENABLED: false,
  BINQASIM_SUPPORT_DEPLOYMENT: undefined as string | undefined,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/core/env/server", () => ({ serverEnv: profile }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));

describe("trusted Tourist Mecca profile", () => {
  it.each([
    [false, undefined, 404],
    [true, "binqasim", 404],
    [true, undefined, 200],
  ] as const)("guards project routes with enabled=%s and deployment=%s", async (enabled, deployment, status) => {
    vi.resetModules();
    profile.TOURISTMECCA_ENABLED = enabled;
    profile.BINQASIM_SUPPORT_DEPLOYMENT = deployment;
    const { touristMeccaRoute, requireTouristMecca } = await import("./deployment");
    const handler = vi.fn((_request: Request) => new Response("test", { status: 200 }));
    const route = touristMeccaRoute(handler);
    expect((await route(new Request("https://cms.test/api/website?TOURISTMECCA_ENABLED=true", {
      headers: { "x-site-key": "touristmecca" },
    }))).status).toBe(status);
    expect(handler).toHaveBeenCalledTimes(status === 200 ? 1 : 0);
    if (status === 200) expect(() => requireTouristMecca()).not.toThrow();
    else expect(() => requireTouristMecca()).toThrow("NOT_FOUND");
  });
});
