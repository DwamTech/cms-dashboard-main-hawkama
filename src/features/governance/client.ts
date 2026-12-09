"use client";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  type ReactNode,
} from "react";
export async function governanceApi<T>(
  path = "",
  init?: RequestInit,
  section: PageSection = "governance",
): Promise<T> {
  const response = await fetch(
    `${section === "governance" ? "/api/governance-pages" : `/api/content-pages/${section}`}${path}`,
    {
      ...init,
      cache: "no-store",
    },
  );
  const payload = await response.json();
  if (!response.ok || !payload.success) {
    const fields = payload.error?.fieldErrors as
      Record<string, string[]> | undefined;
    throw new Error(
      fields
        ? Object.values(fields).flat().join(" ")
        : payload.error?.message || "تعذر تحميل بيانات الصفحات.",
    );
  }
  return payload.data.data as T;
}
export function notifyGovernanceChange() {
  window.dispatchEvent(new Event("governance-pages-changed"));
}

export type PageSection = "governance" | "programs" | "publications";
const SectionContext = createContext<PageSection>("governance");
export function PageSectionProvider({
  section,
  children,
}: {
  section: PageSection;
  children: ReactNode;
}) {
  return createElement(SectionContext.Provider, { value: section }, children);
}
export function usePageSection() {
  const section = useContext(SectionContext);
  const api = useCallback(
    <T>(path = "", init?: RequestInit) => governanceApi<T>(path, init, section),
    [section],
  );
  return {
    section,
    api,
    base: "/dashboard/" + section,
    label: {
      governance: "الحوكمة",
      programs: "البرامج والأنشطة",
      publications: "الإصدارات",
    }[section],
  };
}
