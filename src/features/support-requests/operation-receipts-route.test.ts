import { describe, expect, it, vi } from "vitest";
vi.mock("@/core/env/server", () => ({
  serverEnv: { BACKEND_API_URL: "https://backend.example.test/api" },
}));
vi.mock("@/server/auth-bff/route-context", () => ({
  createAuthBffRequestContext: () => ({ token: undefined }),
}));
import { POST } from "@/app/api/support-operation-receipts/[kind]/[id]/route";
describe("receipt route mutation origin and authentication", () => {
  it("denies cross-origin upload before any backend operation", async () => {
    const response = await POST(
      new Request(
        "https://dashboard.example.test/api/support-operation-receipts/individual/1",
        { method: "POST", headers: { origin: "https://attacker.example" } },
      ),
      { params: Promise.resolve({ kind: "individual", id: "1" }) },
    );
    expect(response.status).toBe(403);
  });
  it("still requires authentication for same-origin uploads", async () => {
    const response = await POST(
      new Request(
        "https://dashboard.example.test/api/support-operation-receipts/individual/1",
        {
          method: "POST",
          headers: { origin: "https://dashboard.example.test" },
        },
      ),
      { params: Promise.resolve({ kind: "individual", id: "1" }) },
    );
    expect(response.status).toBe(401);
  });
});
