import "server-only";

import { z } from "zod";

import { createBackendUrl } from "@/core/api/laravel-url";
import { serverEnv } from "@/core/env/server";
import {
  allModulesOn,
  dashboardModuleKeys,
  type DashboardModuleKey,
  type DashboardModuleStates,
} from "@/core/config/dashboard-module-keys";

/**
 * Module switches live in the backend (set by the developer account), not in
 * environment files. This process keeps the last known states so the many
 * synchronous checks (`isDashboardModuleEnabled`) stay synchronous: pages
 * refresh it before rendering, other callers refresh it in the background.
 */
const FRESH_MS = 10_000;
const responseSchema = z.object({
  modules: z.record(z.string(), z.boolean()),
  unavailable: z.record(z.string(), z.string()).optional(),
  runtime_managed: z.boolean().optional(),
});

/*
 * Shared through globalThis: Next bundles route handlers and pages separately,
 * so a plain module variable would give each bundle its own copy and a save
 * from the modules tab would not reach the layout that draws the menu.
 */
type Store = {
  states: DashboardModuleStates;
  fetchedAt: number;
  revision: number;
  runtimeManaged: boolean;
  unavailable: Record<string, string>;
  knownKeys: DashboardModuleKey[];
  inFlight: Promise<DashboardModuleStates> | undefined;
};
const globalStore = globalThis as typeof globalThis & {
  __dashboardModules?: Store;
};
const store: Store = (globalStore.__dashboardModules ??= {
  states: allModulesOn,
  fetchedAt: 0,
  revision: 0,
  runtimeManaged: false,
  unavailable: {},
  knownKeys: [],
  inFlight: undefined,
});

function merge(remote: Record<string, boolean>): DashboardModuleStates {
  return Object.fromEntries(
    dashboardModuleKeys.map((key) => [key, remote[key] ?? allModulesOn[key]]),
  ) as DashboardModuleStates;
}

export async function refreshDashboardModules(
  force = false,
): Promise<DashboardModuleStates> {
  if (!force && Date.now() - store.fetchedAt < FRESH_MS) return store.states;
  const base = serverEnv.BACKEND_API_URL;
  if (!base) return store.states;
  const revision = store.revision;
  store.inFlight ??= fetch(createBackendUrl(base, "/dashboard-modules"), {
    headers: { accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  })
    .then(async (response) => {
      const parsed = response.ok
        ? responseSchema.safeParse(await response.json())
        : undefined;
      // Keep the last known states if the backend is briefly unreachable.
      if (parsed?.success && revision === store.revision) {
        store.states = merge(parsed.data.modules);
        store.knownKeys = dashboardModuleKeys.filter((key) => Object.hasOwn(parsed.data.modules, key));
        store.unavailable = parsed.data.unavailable ?? {};
        store.runtimeManaged = parsed.data.runtime_managed ?? false;
        store.fetchedAt = Date.now();
      }
      return store.states;
    })
    .catch(() => store.states)
    .finally(() => {
      store.inFlight = undefined;
    });
  return store.inFlight;
}

/** Last known states; schedules a refresh when they are getting old. */
export function dashboardModules(): DashboardModuleStates {
  if (Date.now() - store.fetchedAt >= FRESH_MS) void refreshDashboardModules();
  return store.states;
}

export function reportedDashboardModules() {
  return Object.fromEntries(store.knownKeys.map((key) => [key, store.states[key]]));
}

export function isModuleOn(key: DashboardModuleKey): boolean {
  return dashboardModules()[key];
}

/** Applied right after the developer saves, so this process reflects it at once. */
export function dashboardModuleMetadata() {
  return {
    unavailable: store.unavailable,
    runtime_managed: store.runtimeManaged,
  };
}

export function setDashboardModules(
  remote: Record<string, boolean>,
  unavailable: Record<string, string> = {},
  runtimeManaged = false,
): void {
  store.revision += 1;
  store.states = merge(remote);
  store.knownKeys = dashboardModuleKeys.filter((key) => Object.hasOwn(remote, key));
  store.unavailable = unavailable;
  store.runtimeManaged = runtimeManaged;
  store.fetchedAt = Date.now();
}
