import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "./route";

const { auth, save } = vi.hoisted(() => ({ auth: vi.fn(), save: vi.fn() }));
vi.mock("@/server/dal/app-auth-guards", () => ({ getServerAuthState: auth }));
vi.mock("@/server/modules/join-navigation", () => ({ writeJoinNavigation: save }));

const url = "https://cms.test/api/settings/join-navigation";
function request(body: object, origin = "https://cms.test") {
  return new Request(url, { method: "PATCH", headers: { origin }, body: JSON.stringify(body) });
}

describe("join application visibility settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.mockResolvedValue({ status: "authenticated", admin: { isDeveloper: true } });
    save.mockResolvedValue(undefined);
  });

  it("saves a single visibility preference", async () => {
    const response = await PATCH(request({ type: "guides", visible: false }));
    expect(response.status).toBe(200);
    expect(save).toHaveBeenCalledExactlyOnceWith("guides", false);
  });

  it("retains the origin and Developer checks", async () => {
    expect((await PATCH(request({ type: "jobs", visible: true }, "https://other.test"))).status).toBe(403);
    auth.mockResolvedValueOnce({ status: "unauthenticated" });
    expect((await PATCH(request({ type: "jobs", visible: true }))).status).toBe(401);
    auth.mockResolvedValueOnce({ status: "authenticated", admin: { role: "admin" } });
    expect((await PATCH(request({ type: "jobs", visible: true }))).status).toBe(403);
    expect(save).not.toHaveBeenCalled();
  });

  it("rejects unsupported types and invalid values", async () => {
    expect((await PATCH(request({ type: "unsupported", visible: false }))).status).toBe(422);
    expect((await PATCH(request({ type: "guides", visible: "false" }))).status).toBe(422);
    expect(save).not.toHaveBeenCalled();
  });
});
