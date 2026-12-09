import { requireSectionPages } from "@/features/governance/dynamic.server";
import { notFound } from "next/navigation";
import { GovernanceManager } from "@/features/governance/manager";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSectionPages("publications");
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  return <GovernanceManager id={id} />;
}
