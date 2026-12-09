import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  token: "test-token" as string | undefined,
  origin: true,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/core/api/server-api-client", () => ({
  serverApiClient: { request: mocks.request },
}));
vi.mock("@/server/auth-bff/route-context", () => ({
  createAuthBffRequestContext: () => ({ token: mocks.token }),
}));
vi.mock("@/server/security/same-origin-request", () => ({
  isSameOriginMutation: () => mocks.origin,
}));
import { uploadVisual } from "./visual-upload-bff";
import { POST as createVisual } from "@/app/api/visual-upload/route";
import { POST as editVisual } from "@/app/api/visual-upload/[id]/route";
beforeEach(() => {
  mocks.request.mockReset();
  mocks.token = "test-token";
  mocks.origin = true;
});
function request() {
  const form = new FormData();
  form.set("file", new File(["video"], "clip.mp4", { type: "video/mp4" }));
  return new Request("https://dashboard.test/api/visual-upload", {
    method: "POST",
    body: form,
  });
}
it("forwards the original multipart stream without buffering and allows long uploads", async () => {
  mocks.request.mockResolvedValue({
    success: true,
    data: { visual: { id: 7 } },
  });
  const req = request();
  const result = await createVisual(req);
  expect(result.status).toBe(201);
  expect(mocks.request).toHaveBeenCalledWith(
    "/visuals",
    expect.objectContaining({
      bodyStream: req.body,
      timeoutMs: 3600000,
      authorization: "Bearer test-token",
    }),
  );
  expect(mocks.request.mock.calls[0]?.[1]).not.toHaveProperty("body");
});
it("preserves update streaming and rejects unauthenticated or cross-origin uploads", async () => {
  mocks.request.mockResolvedValue({ success: true, data: {} });
  expect((await editVisual(request(), { params: Promise.resolve({ id: "7" }) })).status).toBe(200);
  expect(mocks.request.mock.calls[0]?.[0]).toBe("/visuals/7");
  mocks.token = undefined;
  expect((await uploadVisual(request())).status).toBe(401);
  mocks.token = "test-token";
  mocks.origin = false;
  expect((await uploadVisual(request())).status).toBe(403);
});
