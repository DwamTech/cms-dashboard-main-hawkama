import { PackageForm } from "@/features/tourism/presentation/packages-view"; import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
export default async function Page(){await requireDashboardPermission("tourism.packages.create");return <PackageForm/>}
