import { expect, it } from "vitest";
import { isPublicationMediaImageRequest } from "./image-cache-policy";
it("denies optimizer derivatives of protected files including rewritten and encoded URLs", () => {
  for (const url of ["/api/publication-media/uuid/file.jpg", "https://backend.example.test/api/publication-media/uuid", "/api/public/publication-media/uuid", encodeURIComponent(encodeURIComponent("/api/publication-media/uuid"))]) expect(isPublicationMediaImageRequest(url)).toBe(true);
  for (const url of [null, "/logo.png", "https://example.test/storage/old.jpg"]) expect(isPublicationMediaImageRequest(url)).toBe(false);
});
