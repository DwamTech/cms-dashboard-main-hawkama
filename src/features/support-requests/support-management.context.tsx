"use client";
import { createContext, useContext, type ReactNode } from "react";
import {
  unavailableSupportManagement,
  type SupportManagement,
} from "./support-management.contracts";
const Context = createContext(unavailableSupportManagement);
export function SupportManagementProvider({
  value,
  children,
}: {
  value: SupportManagement;
  children: ReactNode;
}) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSupportManagement() {
  return useContext(Context);
}
