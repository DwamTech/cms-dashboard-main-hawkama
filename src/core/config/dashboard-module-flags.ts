export type DashboardFeatureModule =
  | "articles"
  | "activities"
  | "pages"
  | "sections"
  | "governance"
  | "programs"
  | "applications"
  | "feedback"
  | "galleryMedia"
  | "legacyVisuals"
  | "library"
  | "dissertations"
  | "listening"
  | "hadithCards"
  | "hadithDiscussions"
  | "ijazat"
  | "scientificFatwas"
  | "scientificVideos"
  | "libraryIndexes"
  | "librarySubjectIndexes"
  | "libraryAlphaIndexes"
  | "comments"
  | "tourGuides"
  | "tourism";

type OptionalDashboardFeatureModule =
  | "ijazat"
  | "hadithDiscussions"
  | "pages"
  | "libraryAlphaIndexes"
  | "activities"
  | "tourism";

export type DashboardModuleFlags = Readonly<
  Record<
    Exclude<DashboardFeatureModule, OptionalDashboardFeatureModule>,
    boolean
  > &
    Partial<Record<OptionalDashboardFeatureModule, boolean>>
>;

export const disabledDashboardModuleFlags: DashboardModuleFlags = {
  // Shared modules stay enabled when no deployment flags are supplied. This
  // preserves existing installations while allowing this site to hide legacy
  // navigation without deleting or rewriting the shared pages.
  articles: true,
  activities: true,
  pages: false,
  sections: true,
  governance: true,
  programs: true,
  applications: true,
  feedback: true,
  galleryMedia: true,
  legacyVisuals: true,
  library: false,
  dissertations: false,
  listening: false,
  hadithCards: false,
  scientificFatwas: false,
  scientificVideos: false,
  libraryIndexes: false,
  librarySubjectIndexes: false,
  libraryAlphaIndexes: false,
  comments: false,
  tourGuides: false,
  tourism: false,
};
