import { afterEach, expect, it, vi } from "vitest";
import { uploadVisualWithProgress } from "./visual-upload-client";

afterEach(() => vi.unstubAllGlobals());
it("splits large new videos into bounded chunks and reports combined progress", async () => {
  const sent: FormData[] = [];
  class Xhr {
    upload = { onprogress: undefined as ((event: object) => void) | undefined };
    status = 201;
    responseText = "";
    timeout = 0;
    onload?: () => void;
    open(_method: string, url: string) { expect(url).toBe("/api/visual-upload/chunks"); }
    send(body: FormData) {
      sent.push(body);
      this.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 });
      const final = body.get("chunk_index") === "1";
      this.responseText = JSON.stringify({ success: true, data: final ? { visual: { id: 9 } } : { pending: true } });
      this.onload?.();
    }
  }
  vi.stubGlobal("XMLHttpRequest", Xhr);
  const form = new FormData();
  form.set("media_type", "video");
  form.set("file", new File([new Uint8Array(9 * 1024 * 1024)], "test.mp4", { type: "video/mp4" }));
  const progress = vi.fn();
  const result = await uploadVisualWithProgress(form, progress, undefined, true);
  expect(result).toMatchObject({ success: true, id: 9 });
  expect(sent).toHaveLength(2);
  expect((sent[0]!.get("chunk") as File).size).toBe(8 * 1024 * 1024);
  expect((sent[1]!.get("chunk") as File).size).toBe(1024 * 1024);
  expect(sent[0]!.get("upload_id")).toBe(sent[1]!.get("upload_id"));
  expect(progress).toHaveBeenLastCalledWith(100);
});


it("sends all 384 parts for a Tourist Mecca 3 GiB video and rejects the larger file locally", async () => {
  const sent: FormData[] = [];
  class Xhr {
    upload = { onprogress: undefined as ((event: object) => void) | undefined };
    status = 201; responseText = ""; timeout = 0; onload?: () => void;
    open() {}
    send(body: FormData) {
      sent.push(body);
      this.responseText = JSON.stringify({ success: true, data: body.get("chunk_index") === "383" ? { visual: { id: 9 } } : { pending: true } });
      this.onload?.();
    }
  }
  vi.stubGlobal("XMLHttpRequest", Xhr);
  const file = new File(["synthetic"], "large.mp4", { type: "video/mp4" });
  Object.defineProperty(file, "size", { value: 3 * 1024 ** 3 });
  vi.spyOn(file, "slice").mockImplementation(() => new Blob(["chunk"]));
  const form = new FormData();
  form.set("media_type", "video");
  form.set("file", file);
  expect(await uploadVisualWithProgress(form, () => {}, undefined, true)).toMatchObject({success: true, id: 9});
  expect(sent).toHaveLength(384);
  const oversized = new File(["x"], "huge.mp4");
  Object.defineProperty(oversized, "size", { value: 3 * 1024 ** 3 + 1 }); form.set("file", oversized);
  expect(await uploadVisualWithProgress(form, () => {}, undefined, true)).toMatchObject({success: false});
  expect(sent).toHaveLength(384);
});

it("does not report completion if the last part has no saved visual", async () => {
  class Xhr {
    upload = {}; status = 201; timeout = 0;
    responseText = JSON.stringify({success: true, data: {pending: true}});
    onload?: () => void; open() {} send() { this.onload?.(); }
  }
  vi.stubGlobal("XMLHttpRequest", Xhr);
  const file = new File(["x"], "video.mp4");
  Object.defineProperty(file, "size", {value: 9 * 1024 ** 2});
  vi.spyOn(file, "slice").mockImplementation(() => new Blob(["part"]));
  const form = new FormData();
  form.set("media_type", "video");
  form.set("file", file);
  const progress = vi.fn();
  expect(await uploadVisualWithProgress(form, progress, undefined, true)).toMatchObject({success: false});
  expect(progress).not.toHaveBeenCalledWith(100);
});


it.each([
  ["video", false, undefined],
  ["image", true, "17"],
  ["video", true, undefined],
] as const)("uses the stable route for a direct %s save", async (kind, chunking, id) => {
  const form = new FormData();
  form.set("media_type", kind);
  form.set("type", id || !chunking ? "upload" : "link");
  if (form.get("type") === "upload") {
    const file = new File(["fixture"], kind === "image" ? "poster.png" : "clip.mp4");
    Object.defineProperty(file, "size", { value: 9 * 1024 ** 2 });
    form.set("file", file);
  }
  class Xhr {
    upload = {};
    status = id ? 200 : 201;
    responseText = JSON.stringify({ success: true, data: { visual: { id: 17 } } });
    onload?: () => void;
    open(method: string, url: string) {
      expect(method).toBe("POST");
      expect(url).toBe(id ? "/api/visual-upload/17" : "/api/visual-upload");
    }
    send(body: FormData) {
      expect(body.has("chunk")).toBe(false);
      expect(body.get("_method")).toBe(id ? "PUT" : null);
      this.onload?.();
    }
  }
  vi.stubGlobal("XMLHttpRequest", Xhr);
  expect(await uploadVisualWithProgress(form, () => {}, id, chunking)).toMatchObject({
    success: true,
    id: 17,
  });
});
