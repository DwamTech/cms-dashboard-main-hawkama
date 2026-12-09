import {
  getSupport,
  updateSupport,
  updateSupportBulk,
} from "./settings.client";
import type { SupportSettingKey, SupportSettings } from "./settings.contracts";

type Snapshot = {
  settings?: SupportSettings | undefined;
  loading: boolean;
  saving: boolean;
  error: string;
  notice: string;
};
const initial: Snapshot = {
  loading: true,
  saving: false,
  error: "",
  notice: "",
};

/** Shared server-confirmed state for Settings and both support heroes. */
export function createSupportModuleStore(
  api = { getSupport, updateSupport, updateSupportBulk },
) {
  let state: Snapshot = initial;
  let load: Promise<void> | undefined;
  let mutation: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  const publish = (next: Snapshot) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const refresh = (): Promise<void> => {
    if (load) return load;
    publish({ ...state, loading: true, settings: undefined });
    load = api
      .getSupport()
      .then((settings) => {
        publish({ ...state, settings, loading: false, error: "" });
      })
      .catch(() => {
        publish({
          loading: false,
          saving: state.saving,
          error: "تعذر التحقق من حالة الخدمات. أعد المحاولة.",
          notice: "",
        });
      })
      .finally(() => {
        load = undefined;
      });
    return load;
  };
  const change = (
    key: SupportSettingKey | "bulk",
    value: boolean,
  ): Promise<void> => {
    if (mutation) return mutation;
    if (!state.settings || state.loading) return Promise.resolve();
    publish({ ...state, saving: true, error: "", notice: "" });
    mutation = (async () => {
      let failed = false;
      try {
        if (key === "bulk") await api.updateSupportBulk(value);
        else await api.updateSupport(key, value);
      } catch {
        failed = true;
      }
      // The write response is a message; reread the authoritative settings even on failure.
      if (load) await load;
      await refresh();
      publish({
        ...state,
        saving: false,
        error: failed
          ? state.settings
            ? "تعذر تطبيق التغيير. تم تحديث الحالة من الخادم؛ أعد المحاولة."
            : "تعذر تطبيق التغيير والتحقق من حالة الخدمة. أعد المحاولة."
          : state.error,
        notice: !failed && state.settings ? "تم تحديث الخدمة." : "",
      });
      try {
        if (typeof window !== "undefined")
          window.localStorage.setItem(
            "support-settings-changed",
            String(Date.now()),
          );
      } catch {
        /* Storage may be disabled; the current tab is already synchronized. */
      }
    })().finally(() => {
      mutation = undefined;
    });
    return mutation;
  };
  return {
    getSnapshot: () => state,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    refresh: () => mutation ?? refresh(),
    change,
  };
}
export const supportModuleStore = createSupportModuleStore();
