import { PackageForm } from "@/features/tourism/presentation/packages-view"; import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
export default async function Page({params}:{params:Promise<{package:string}>}){await requireDashboardPermission("tourism.packages.update");return <PackageForm id={(await params).package}/>}
