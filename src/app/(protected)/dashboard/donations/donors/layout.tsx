import type { ReactNode } from "react";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = {
  robots: { index: false, follow: false, noarchive: true },
};
export default function DonorsLayout({ children }: { children: ReactNode }) {
  return children;
}
