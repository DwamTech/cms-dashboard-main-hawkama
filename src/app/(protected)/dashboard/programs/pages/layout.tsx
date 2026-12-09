import type { ReactNode } from "react";
import { PageSectionProvider } from "@/features/governance/client";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <PageSectionProvider section="programs">{children}</PageSectionProvider>
  );
}
