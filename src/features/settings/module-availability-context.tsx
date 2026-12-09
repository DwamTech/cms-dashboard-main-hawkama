"use client";
import { createContext, useContext, type ReactNode } from "react";
import {
  disabledDashboardModuleFlags,
  type DashboardModuleFlags,
} from "@/core/config/dashboard-module-flags";
const ModuleAvailabilityContext = createContext<DashboardModuleFlags>(
  disabledDashboardModuleFlags,
);
export function ModuleAvailabilityProvider({
  flags,
  children,
}: {
  flags: DashboardModuleFlags;
  children: ReactNode;
}) {
  return (
    <ModuleAvailabilityContext.Provider value={flags}>
      {children}
    </ModuleAvailabilityContext.Provider>
  );
}
export const useModuleAvailability = () =>
  useContext(ModuleAvailabilityContext);
