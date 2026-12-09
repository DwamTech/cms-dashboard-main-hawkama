import type { LibraryIndexType } from "./subject-indexes.contracts";

export type SubjectIndexRouteContext = Readonly<{
  type: LibraryIndexType;
  basePath: "/dashboard/library-subject-indexes" | "/dashboard/library-alpha-indexes";
}>;

export const subjectIndexRouteContext: SubjectIndexRouteContext = {
  type: "subject_index",
  basePath: "/dashboard/library-subject-indexes",
};

export const alphaIndexRouteContext: SubjectIndexRouteContext = {
  type: "alpha_index",
  basePath: "/dashboard/library-alpha-indexes",
};
