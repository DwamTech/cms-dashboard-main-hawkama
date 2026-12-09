"use client";
import { createContext, useContext, type ReactNode } from "react";
const DeploymentContext = createContext(false);
export function TouristMeccaProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <DeploymentContext.Provider value={enabled}>
      {children}
    </DeploymentContext.Provider>
  );
}
export function useTouristMecca() {
  return useContext(DeploymentContext);
}

const BinqasimSupportContext = createContext(false);
export function BinqasimSupportProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <BinqasimSupportContext.Provider value={enabled}>
      {children}
    </BinqasimSupportContext.Provider>
  );
}
export function useBinqasimSupportReports() {
  return useContext(BinqasimSupportContext);
}
