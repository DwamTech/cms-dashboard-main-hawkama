import { afterEach, describe, expect, it, vi } from "vitest";
import { getPackage, listPackageGuides, packageAction, slotAction, slots } from "./tourism-packages.client";

afterEach(() => vi.unstubAllGlobals());

describe("Tourism package BFF response", () => {
  it("returns the package and slots inside Laravel resource envelopes", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: { data: { id: 2, name: "E2E_TEST Package" } } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: { data: [{ id: 4, replacement_required: true }] } }) });
    vi.stubGlobal("fetch", fetch);

    expect(await getPackage(2)).toMatchObject({ id: 2, name: "E2E_TEST Package" });
    expect(await slots(2)).toMatchObject([{ id: 4, replacement_required: true }]);
  });

  it("loads approved Tourism guides without the optional TourGuides module", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: [{ id: 3, name: "E2E_TEST Guide A" }] }) }));

    expect(await listPackageGuides()).toEqual([{ id: 3, name: "E2E_TEST Guide A" }]);
  });

  it("sends an empty JSON body for package and slot actions", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: { data: { id: 4 } } }) });
    vi.stubGlobal("fetch", fetch);

    await slotAction(4, "approve");
    await packageAction(2, "publish");
    expect(fetch.mock.calls.map(([, options]) => options.body)).toEqual(["{}", "{}"]);
  });
});
