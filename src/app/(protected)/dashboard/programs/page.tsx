import type { Metadata } from "next";
import { serverEnv } from "@/core/env/server";
import { GovernanceManager } from "@/features/governance/manager";
import { LibraryAreaListPage } from "@/features/books/presentation/library-area-pages";

export const metadata: Metadata = { title: "إدارة البرامج والأنشطة" };

export default function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return serverEnv.TOURISTMECCA_ENABLED && serverEnv.BINQASIM_SUPPORT_DEPLOYMENT !== "binqasim"
    ? <GovernanceManager />
    : <LibraryAreaListPage area="programs" searchParams={searchParams} />;
}
