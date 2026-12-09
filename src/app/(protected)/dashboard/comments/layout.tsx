import type { ReactNode } from "react";

import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function CommentsLayout({ children }: { children: ReactNode }) {
  await requireDashboardModuleEnabled("comments");
  return children;
}
