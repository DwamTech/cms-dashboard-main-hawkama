import { afterEach, describe, expect, it, vi } from "vitest";

import { getBooking, getPastTrip, history, listMedia, listPastTrips, savePastTrip } from "./tourism-operations.client";

afterEach(() => vi.unstubAllGlobals());

describe("admin tourism booking detail", () => {
  it("unwraps the Laravel resource before the view reads visitor details", async () => {
    const booking = {
      id: 3,
      booking_number: "TEST-BOOKING-3",
      booking_type: "guide_direct",
      status: "pending",
      visitor: { name: "زائر تجريبي", phone: "01000000000", email: "" },
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { data: booking } }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getBooking("3")).resolves.toEqual(booking);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tourism/bookings/3",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("reports an incomplete resource instead of crashing while rendering", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ success: true, data: { data: null } }), {
          status: 200,
        }),
      ),
    );

    await expect(getBooking("3")).rejects.toThrow("بيانات الحجز غير مكتملة");
  });
});

describe("admin Past Trips API contracts", () => {
  const trip = { id: 9, title: "رحلة العلا", description: "وصف", cover_image: "https://media.test/cover.webp", status: "published", published_at: "2026-09-29T12:00:00Z" };

  it("preserves Laravel pagination from the Past Trips list response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { data: [trip], links: {}, meta: { current_page: 1, last_page: 1, total: 1 } } }), { status: 200 })));
    await expect(listPastTrips()).resolves.toMatchObject({ data: [trip], meta: { total: 1 } });
  });

  it("unwraps nested Laravel detail and create/update resources before using the id", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { data: trip } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { data: { ...trip, id: 10 } } }), { status: 201 })));
    await expect(getPastTrip("9")).resolves.toEqual(trip);
    const form = new FormData(); form.set("title", "رحلة جديدة");
    await expect(savePastTrip(form)).resolves.toMatchObject({ id: 10 });
  });

  it("unwraps public media URLs and returns the scoped audit collection shape", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { data: [{ id: 2, url: "https://media.test/photo.webp", alt_text: null, sort_order: 0 }] } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { data: [{ id: 4, action: "past_trip_created", created_at: "2026-09-29T12:00:00Z" }], links: {}, meta: { current_page: 1, last_page: 1 } } }), { status: 200 })));
    await expect(listMedia("9")).resolves.toEqual([{ id: 2, url: "https://media.test/photo.webp", alt_text: null, sort_order: 0 }]);
    await expect(history("past-trips/9/audit-logs")).resolves.toMatchObject({ data: [{ action: "past_trip_created" }] });
  });

  it("localizes Past Trip validation errors without exposing Laravel messages", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false, error: { status: 422, fieldErrors: { cover_image: ["The cover image must be an image."] } } }), { status: 422 })));
    const form = new FormData(); form.set("title", "رحلة");
    await expect(savePastTrip(form)).rejects.toThrow("صورة الغلاف يجب أن تكون JPEG أو PNG أو WebP");
  });

  it("shows a safe Arabic permission error for an unavailable Past Trip audit endpoint", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false, error: { status: 403, message: "Forbidden" } }), { status: 403 })));
    await expect(history("past-trips/9/audit-logs")).rejects.toThrow("لا تملك صلاحية عرض سجل التغييرات.");
  });
});
