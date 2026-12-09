"use client";
import { useEffect, useSyncExternalStore } from "react";
import { supportModuleStore } from "./support-module-store";

export function useSupportModules(enabled = true) {
  const state = useSyncExternalStore(
    supportModuleStore.subscribe,
    supportModuleStore.getSnapshot,
    supportModuleStore.getServerSnapshot,
  );
  useEffect(() => {
    if (!enabled) return;
    void supportModuleStore.refresh();
    const refresh = () => {
      if (
        document.visibilityState === "visible" &&
        !supportModuleStore.getSnapshot().saving
      )
        void supportModuleStore.refresh();
    };
    const storage = (event: StorageEvent) => {
      if (event.key === "support-settings-changed") refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", storage);
    };
  }, [enabled]);
  return {
    ...state,
    change: supportModuleStore.change,
    refresh: supportModuleStore.refresh,
  };
}
