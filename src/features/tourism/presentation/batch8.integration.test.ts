import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const booking = source("src/features/tourism/presentation/bookings-view.tsx");
const trip = source("src/features/tourism/presentation/past-trip-view.tsx");
const audit = source("src/features/tourism/presentation/audit-view.tsx");
const client = source("src/features/tourism/application/tourism-operations.client.ts");

describe("Batch 8 admin tourism contracts", () => {
  it("keeps booking search, created-at filters and pagination", () => {
    expect(booking).toContain('p.set("search"');
    expect(booking).toContain('p.set("date_from"');
    expect(booking).toContain('p.set("date_to"');
    expect(booking).toContain("setPage");
  });
  it("keeps health data off the booking list and in detail only", () => {
    expect(booking).toContain("health_condition_details");
    expect(booking).not.toContain("health_condition_details</");
  });
  it("reviews only pending bookings without local seat mutation", () => {
    expect(booking).toContain('x.status === "pending"');
    expect(booking).toContain("reviewBooking");
    expect(booking).not.toContain("booked_seats");
  });
  it("validates a reject reason and hides review actions without permission", () => {
    expect(booking).toContain('action === "reject" && !reason.trim()');
    expect(booking).toContain("سبب رفض الحجز مطلوب.");
    expect(booking).toContain('canManage && x.status === "pending"');
    expect(client).toContain("reason?{reason}:{}");
  });
  it("supports past-trip CRUD, single gallery upload and delete only", () => {
    expect(trip).toContain("savePastTrip");
    expect(trip).toContain("uploadMedia");
    expect(trip).toContain("removeMedia");
    expect(trip).toContain('name="alt_text"');
    expect(trip).toContain('name="sort_order"');
    expect(trip).not.toContain("bulk");
  });
  it("uses confirmation-backed past-trip status actions", () => {
    expect(trip).toContain("pastTripAction");
    expect(trip).toContain("<Dialog");
  });
  it("makes gallery mutations confirmation-backed and idempotent while busy", () => {
    expect(trip).toContain("if (busy) return");
    expect(trip).toContain("setMediaToDelete");
    expect(trip).toContain("deleteMedia");
    expect(trip).toContain("open={Boolean(mediaToDelete)}");
    expect(trip).toContain("loading={busy}");
  });
  it("renders unified audit with all supported filters and readable metadata", () => {
    expect(audit).toContain('params.set("source"');
    expect(audit).toContain('params.set("action"');
    expect(audit).toContain('params.set("actor_id"');
    expect(audit).toContain('params.set("resource_id"');
    expect(audit).toContain('params.set("date_from"');
    expect(audit).toContain('params.set("date_to"');
    expect(audit).toContain("Object.entries(item.metadata).slice(0, 6)");
  });
  it("declares resource history endpoints without forcing one schema", () => {
    expect(client).toContain("export const history");
    expect(source("src/app/(protected)/dashboard/tourism/bookings/[booking]/page.tsx")).toContain("bookings/${booking}/audit-logs");
    expect(source("src/app/(protected)/dashboard/tourism/past-trips/[trip]/page.tsx")).toContain("past-trips/${trip}/audit-logs");
    expect(source("src/app/(protected)/dashboard/tourism/packages/[package]/page.tsx")).toContain("packages/${packageId}/audit-logs");
    expect(source("src/app/(protected)/dashboard/tourism/tours/[tour]/page.tsx")).toContain("tours/${tour}/pricing-logs");
  });
});
