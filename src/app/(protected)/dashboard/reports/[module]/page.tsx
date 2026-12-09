import { redirect } from "next/navigation";

/** Old per-module report links now open the matching tab of the reports workspace. */
const tabFor: Record<string, string> = {
  support: "support",
  feedback: "feedback",
  content: "content",
};

export default async function LegacyReportModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  const tab = tabFor[module];
  redirect(tab ? `/dashboard/reports?tab=${tab}` : "/dashboard/reports");
}
