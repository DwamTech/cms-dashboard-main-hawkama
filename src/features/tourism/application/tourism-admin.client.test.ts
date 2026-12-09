import { afterEach, expect, it, vi } from "vitest";
import { getGuideTour, listTourismGuides } from "./tourism-admin.client";

afterEach(() => vi.unstubAllGlobals());

it("loads active Tourism guides from the Tourism BFF", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: [{ id: 3, name: "E2E_TEST Guide" }] }) }));
  expect(await listTourismGuides()).toEqual([{ id: 3, name: "E2E_TEST Guide" }]);
});

it("trims and forwards only a non-empty guide name search", async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: [] }) });
  vi.stubGlobal("fetch", fetch);
  await listTourismGuides(undefined, "  جدة  ");
  expect(fetch.mock.calls[0]?.[0]).toBe("/api/tourism/guides?search=%D8%AC%D8%AF%D8%A9");
  await listTourismGuides(undefined, "   ");
  expect(fetch.mock.calls[1]?.[0]).toBe("/api/tourism/guides");
});

it("unwraps a Laravel resource before rendering tour detail", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: { data: { id: 4, title: "E2E_TEST Tour" } } }) }));
  expect(await getGuideTour(4)).toMatchObject({ id: 4, title: "E2E_TEST Tour" });
});
