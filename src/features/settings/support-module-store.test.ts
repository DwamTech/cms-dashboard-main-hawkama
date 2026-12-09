import { describe, it, expect, vi } from "vitest";
import { createSupportModuleStore } from "./support-module-store";
import { supportSettingsSchema } from "./settings.contracts";
const settings = supportSettingsSchema.parse({
  site_status: "open",
  individual_support_enabled: true,
  institutional_support_enabled: true,
  module_articles_enabled: true,
  module_audios_enabled: true,
  module_visuals_enabled: true,
  module_galleries_enabled: true,
  module_library_enabled: true,
  module_links_enabled: true,
});
function fixture() {
  let actual = { ...settings };
  const api = {
    getSupport: vi.fn(async () => ({ ...actual })),
    updateSupport: vi.fn(async (key: string, value: boolean) => {
      actual = { ...actual, [key]: value };
      return { message: "ok" };
    }),
    updateSupportBulk: vi.fn(async (value: boolean) => {
      actual = {
        ...actual,
        individual_support_enabled: value,
        institutional_support_enabled: value,
      };
      return { message: "ok" };
    }),
  };
  return {
    api,
    store: createSupportModuleStore(api),
    externalChange: () => {
      actual = { ...actual, individual_support_enabled: false };
    },
  };
}
describe("shared module activation", () => {
  it("notifies every subscriber and reads actual server state after individual and bulk writes", async () => {
    const { api, store } = fixture();
    const first = vi.fn(),
      second = vi.fn();
    store.subscribe(first);
    store.subscribe(second);
    await store.refresh();
    await store.change("individual_support_enabled", false);
    expect(store.getSnapshot().settings?.individual_support_enabled).toBe(
      false,
    );
    expect(first).toHaveBeenCalled();
    expect(second).toHaveBeenCalled();
    await store.change("bulk", false);
    expect(store.getSnapshot().settings?.institutional_support_enabled).toBe(
      false,
    );
    expect(api.getSupport).toHaveBeenCalledTimes(3);
  });
  it("serializes rapid changes and does not optimistically fabricate a state", async () => {
    const { api, store } = fixture();
    await store.refresh();
    let release!: () => void;
    api.updateSupport.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve({ message: "ok" });
        }),
    );
    const first = store.change("individual_support_enabled", false);
    const second = store.change("institutional_support_enabled", false);
    expect(first).toBe(second);
    expect(store.getSnapshot().saving).toBe(true);
    expect(store.getSnapshot().settings?.individual_support_enabled).toBe(true);
    release();
    await first;
    expect(api.updateSupport).toHaveBeenCalledTimes(1);
  });
  it("recovers actual server state when a write fails or returns after an external change", async () => {
    const { api, store, externalChange } = fixture();
    await store.refresh();
    externalChange();
    api.updateSupport.mockRejectedValueOnce(new Error("network"));
    await store.change("individual_support_enabled", true);
    expect(store.getSnapshot().settings?.individual_support_enabled).toBe(
      false,
    );
    expect(store.getSnapshot().error).toContain("تعذر");
  });
  it("hides unknown numbers after a failed recovery read and supports retry", async () => {
    const { api, store } = fixture();
    await store.refresh();
    api.getSupport.mockRejectedValueOnce(new Error());
    await store.change("individual_support_enabled", false);
    expect(store.getSnapshot().settings).toBeUndefined();
    expect(store.getSnapshot().error).toContain("التحقق");
    await store.refresh();
    expect(store.getSnapshot().settings?.individual_support_enabled).toBe(
      false,
    );
  });
});
