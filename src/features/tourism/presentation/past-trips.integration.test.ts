import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("Admin Past Trips experience", () => {
  const list = source("src/features/tourism/presentation/past-trips-list.tsx");
  const view = source("src/features/tourism/presentation/past-trip-view.tsx");
  const client = source("src/features/tourism/application/tourism-operations.client.ts");

  it("shows safe cover previews, localized status, publication date, and direct detail/edit actions", () => {
    expect(list).toContain("trip.cover_image");
    expect(list).toContain("onError");
    expect(list).toContain("TourismStatusBadge");
    expect(list).toContain("trip.published_at");
    expect(list).toContain("/dashboard/tourism/past-trips/${trip.id}/edit");
    expect(list).toContain("لا توجد رحلات سابقة");
  });

  it("uses returned resource ids after create and hydrates existing edit values", () => {
    expect(client).toContain("request<{data:PastTrip}>");
    expect(client).toContain(".then((resource)=>resource.data)");
    expect(view).toContain("location.assign(`/dashboard/tourism/past-trips/${saved.id}`)");
    expect(view).toContain("defaultValue={trip?.title}");
    expect(view).toContain("defaultValue={trip?.description ?? \"\"}");
  });


  it("keeps audit history on the scoped endpoint and maps recorded Past Trip events to Arabic", () => {
    const page = source("src/app/(protected)/dashboard/tourism/past-trips/[trip]/page.tsx");
    const labels = source("src/features/tourism/presentation/tourism-audit-labels.ts");
    expect(page).toContain("past-trips/${trip}/audit-logs");
    expect(labels).toContain('past_trip_created: "إنشاء رحلة سابقة"');
    expect(labels).toContain('past_trip_published: "نشر الرحلة السابقة"');
    expect(labels).toContain('past_trip_archived: "أرشفة الرحلة السابقة"');
  });
});
