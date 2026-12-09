import "server-only";

import type { DashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import type { DashboardModuleStates } from "@/core/config/dashboard-module-keys";
import { dynamicGovernanceEnabled } from "@/features/governance/dynamic.server";
import { governanceDeployment } from "@/features/governance/governance.server";
import { dashboardModuleMetadata } from "./dashboard-modules";

/**
 * The navigation's module flags: the developer switches, with governance also
 * depending on which governance contract this deployment runs. One place, used
 * by the protected layout and by the pages that need the same truth.
 */
export function resolveModuleFlags(
  modules: DashboardModuleStates,
): DashboardModuleFlags {
  return {
    articles: modules.articles,
    activities: modules.activities,
    pages: modules.pages,
    sections: modules.sections,
    governance:
      modules.governance &&
      (dashboardModuleMetadata().runtime_managed || dynamicGovernanceEnabled || governanceDeployment.legacy),
    programs: modules.programs,
    applications: modules.applications,
    feedback: modules.feedback,
    galleryMedia: modules.galleryMedia,
    legacyVisuals: modules.legacyVisuals,
    library: modules.library,
    dissertations: modules.dissertations,
    listening: modules.listening,
    hadithCards: modules.hadithCards,
    scientificFatwas: modules.scientificFatwas,
    hadithDiscussions: modules.hadithDiscussions,
    ijazat: modules.ijazat,
    scientificVideos: modules.scientificVideos,
    libraryIndexes: modules.libraryIndexes,
    librarySubjectIndexes: modules.librarySubjectIndexes,
    libraryAlphaIndexes: modules.libraryAlphaIndexes,
    comments: modules.comments,
    tourGuides: modules.tourGuides,
    tourism: modules.tourism,
  } as const;
}
