import { afterEach, expect, it, vi } from "vitest";
import { pageVideoChunkBytes, uploadPageAsset } from "./asset-upload-client";

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

function mockXhr(
  responses: Array<{ status?: number; data?: object; networkError?: boolean }>,
) {
  const sent: FormData[] = [];
  const urls: string[] = [];
  class Xhr {
    upload = { onprogress: null as ((event: object) => void) | null };
    timeout = 0;
    status = 200;
    responseText = "";
    onload = () => {};
    onerror = () => {};
    ontimeout = () => {};
    onabort = () => {};
    open(_method: string, url: string) {
      urls.push(url);
    }
    send(body: FormData) {
      sent.push(body);
      const response = responses.shift();
      if (!response) throw new Error("Unexpected upload");
      this.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 });
      this.upload.onprogress?.({ lengthComputable: true, loaded: 2, total: 2 });
      if (response.networkError) {
        this.onerror();
        return;
      }
      this.status = response.status ?? 201;
      this.responseText = JSON.stringify(
        response.data ?? {
          success: true,
          data: { data: { url: "https://example.com/video.mp4" } },
        },
      );
      this.onload();
    }
  }
  vi.stubGlobal("XMLHttpRequest", Xhr);
  return { sent, urls };
}

function largeFile() {
  const file = new File(["video"], "clip.mp4", { type: "video/mp4" });
  Object.defineProperty(file, "size", { value: pageVideoChunkBytes + 1024 });
  const slice = vi
    .spyOn(file, "slice")
    .mockImplementation(() => new Blob(["chunk"]));
  return { file, slice };
}

it("splits large videos, preserves metadata and reports monotonic overall progress", async () => {
  const { sent, urls } = mockXhr([
    {
      data: {
        success: true,
        data: { data: { pending: true, received: 1, total: 2 } },
      },
    },
    {},
  ]);
  const { file, slice } = largeFile();
  const progress: number[] = [];
  expect(
    await uploadPageAsset(file, "video", "programs", (n) => progress.push(n)),
  ).toEqual({ url: "https://example.com/video.mp4" });
  expect(sent).toHaveLength(2);
  expect(urls).toEqual(Array(2).fill("/api/content-pages/programs/assets"));
  expect(sent[0]!.get("upload_id")).toBe(sent[1]!.get("upload_id"));
  expect(sent[0]!.get("chunk_count")).toBe("2");
  expect(sent[1]!.get("chunk_index")).toBe("1");
  expect(sent[0]!.get("file_size")).toBe(String(file.size));
  expect(slice.mock.calls).toEqual([
    [0, pageVideoChunkBytes],
    [pageVideoChunkBytes, file.size],
  ]);
  expect(progress).toEqual([...progress].sort((a, b) => a - b));
  expect(progress.at(-1)).toBe(100);
});

it("retries only the failed chunk instead of restarting the video", async () => {
  const { sent } = mockXhr([
    {
      data: {
        success: true,
        data: { data: { pending: true, received: 1, total: 2 } },
      },
    },
    { networkError: true },
    {},
  ]);
  await uploadPageAsset(largeFile().file, "video", "governance", () => {});
  expect(sent.map((body) => body.get("chunk_index"))).toEqual(["0", "1", "1"]);
});

it("uploads small files normally and does not retry validation failures", async () => {
  const { sent } = mockXhr([
    {
      status: 422,
      data: {
        success: false,
        error: { fieldErrors: { file: ["Invalid video"] } },
      },
    },
  ]);
  await expect(
    uploadPageAsset(
      new File(["x"], "small.mp4"),
      "video",
      "publications",
      () => {},
    ),
  ).rejects.toThrow("Invalid video");
  expect(sent).toHaveLength(1);
  expect(sent[0]!.has("upload_id")).toBe(false);
});

it("does not send subsequent chunks when the server fails to acknowledge the previous one", async () => {
  const { sent } = mockXhr([{}]);
  await expect(
    uploadPageAsset(largeFile().file, "video", "governance", () => {}),
  ).rejects.toThrow();
  expect(sent).toHaveLength(1);
});


it("accepts Tourist Mecca 3 GiB as 48 chunks and keeps the shared limit", async () => {
  const file = new File(["synthetic"], "large.mp4", { type: "video/mp4" });
  Object.defineProperty(file, "size", { value: 3 * 1024 ** 3 });
  vi.spyOn(file, "slice").mockImplementation(() => new Blob(["chunk"]));
  const responses = Array.from({ length: 48 }, (_, index) => index < 47
    ? { data: { success: true, data: { data: { pending: true, received: index + 1, total: 48 } } } }
    : {});
  const { sent } = mockXhr(responses);
  await expect(uploadPageAsset(file, "video", "governance", () => {}, false)).rejects.toThrow("1");
  expect(sent).toHaveLength(0);
  await uploadPageAsset(file, "video", "governance", () => {}, true);
  expect(sent).toHaveLength(48);
  expect(sent.at(-1)!.get("chunk_index")).toBe("47");
  const oversized = new File(["x"], "too-large.mp4");
  Object.defineProperty(oversized, "size", { value: 3 * 1024 ** 3 + 1 });
  await expect(uploadPageAsset(oversized, "video", "governance", () => {}, true)).rejects.toThrow("3");
});

it("waits after a rate limit and retries the same chunk", async () => {
  vi.useFakeTimers();
  const { sent } = mockXhr([{status: 429}, {data: {success: true, data: {data: {pending: true, received: 1, total: 2}}}}, {}]);
  const upload = uploadPageAsset(largeFile().file, "video", "governance", () => {});
  expect(sent).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(59999);
  expect(sent).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  await upload;
  expect(sent.map(body => body.get("chunk_index"))).toEqual(["0", "0", "1"]);
});
