import { requireSectionPages } from "@/features/governance/dynamic.server";
import { GovernanceManager } from "@/features/governance/manager";
export default async function Page() {
  await requireSectionPages("publications");
  return <GovernanceManager id="new" />;
}
