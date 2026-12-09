import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");
const view = source("src/features/tourism/presentation/past-trip-view.tsx");

it("renders media only from public URLs and handles missing or broken images", () => {
  const mediaResource = source(
    "../DwamCMS/app/Modules/Tourism/Http/Resources/TourismPastTripMediaResource.php",
  );
  expect(mediaResource).toContain("Storage::disk('public')->url($this->path)");
  expect(view).toContain("item.url ? <img");
  expect(view).toContain("الصورة غير متاحة حاليًا.");
  expect(view).toContain("لا توجد صور في المعرض");
});
