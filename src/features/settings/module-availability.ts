import type {
  DashboardFeatureModule,
  DashboardModuleFlags,
} from "@/core/config/dashboard-module-flags";
import {
  dashboardModuleByPermission,
  dashboardRouteAliases,
} from "@/core/authorization/dashboard-modules";
import type { DashboardPermission } from "@/features/auth/domain/auth.contracts";
import {
  supportSettingKeys,
  type SupportSettingKey,
  type SupportSettings,
} from "./settings.contracts";

const settingByModule: Partial<
  Record<DashboardFeatureModule, SupportSettingKey>
> = {
  articles: "module_articles_enabled",
  feedback: "module_feedback_enabled",
  listening: "module_listening_enabled",
  hadithCards: "module_hadith_cards_enabled",
  legacyVisuals: "module_visuals_enabled",
  scientificVideos: "module_scientific_videos_enabled",
  galleryMedia: "module_galleries_enabled",
  library: "module_library_enabled",
  dissertations: "module_dissertations_enabled",
  scientificFatwas: "module_scientific_fatwas_enabled",
};

/** Supported deployment modules remain manageable even when their public switch is off. */
export function supportedSettingKeys(
  flags: DashboardModuleFlags,
): SupportSettingKey[] {
  const supported = new Set<SupportSettingKey>([
    "individual_support_enabled",
    "institutional_support_enabled",
  ]);
  for (const [module, key] of Object.entries(settingByModule))
    if (flags[module as DashboardFeatureModule]) supported.add(key);
  return supportSettingKeys.filter((key) => supported.has(key));
}

/** UI grant availability is separate from stored permissions and Backend authorization. */
export function contentPermissionEnabled(
  permission: DashboardPermission,
  flags: DashboardModuleFlags,
  settings?: SupportSettings,
): boolean {
  const metadata = dashboardModuleByPermission[permission];
  if (metadata.group !== "content") return true;
  if (!settings) return false;
  const features: DashboardFeatureModule[] = [];
  if (metadata.featureFlag) features.push(metadata.featureFlag);
  for (const alias of dashboardRouteAliases)
    if (alias.permission === permission) features.push(alias.featureFlag);
  if (permission.startsWith("pages.")) features.push("pages");
  if (permission.startsWith("fatwas.")) features.push("scientificFatwas");
  return features.some(
    (feature) =>
      flags[feature] &&
      (!settingByModule[feature] || settings[settingByModule[feature]!]),
  );
}
