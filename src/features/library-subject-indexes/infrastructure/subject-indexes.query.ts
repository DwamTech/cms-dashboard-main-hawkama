import type {
  SubjectIndexItemsQuery,
  SubjectIndexesQuery,
} from "../domain/subject-indexes.contracts";
import {
  DEFAULT_SUBJECT_INDEX_PAGE_SIZE,
  subjectIndexItemsQuerySchema,
  subjectIndexesQuerySchema,
} from "../domain/subject-indexes.schemas";

type SearchInput = Record<string, string | string[] | undefined>;

function normalizeQuery<T>(
  input: SearchInput,
  schema: {
    safeParse: (
      value: Record<string, string>,
    ) => { success: true; data: T } | { success: false };
  },
): T {
  const candidate: Record<string, string> = {};
  for (const key of ["type", "search", "page", "per_page"] as const) {
    const raw = input[key];
    if (typeof raw === "string" && raw.trim() !== "")
      candidate[key] = raw.trim();
  }
  const parsed = schema.safeParse(candidate);
  return parsed.success ? parsed.data : ({ page: 1, per_page: DEFAULT_SUBJECT_INDEX_PAGE_SIZE } as T);
}

export function normalizeSubjectIndexesQuery(
  input: SearchInput,
): SubjectIndexesQuery {
  return normalizeQuery(input, subjectIndexesQuerySchema);
}

export function normalizeSubjectIndexItemsQuery(
  input: SearchInput,
): SubjectIndexItemsQuery {
  return normalizeQuery(input, subjectIndexItemsQuerySchema);
}

function queryParams(query: SubjectIndexesQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.type && query.type !== "subject_index") params.set("type", query.type);
  if (query.search) params.set("search", query.search);
  if (query.page !== 1) params.set("page", String(query.page));
  if (query.per_page !== DEFAULT_SUBJECT_INDEX_PAGE_SIZE) params.set("per_page", String(query.per_page));
  return params;
}

export function subjectIndexesListHref(
  query: SubjectIndexesQuery,
  overrides: Partial<SubjectIndexesQuery> = {},
): string {
  const params = queryParams({ ...query, ...overrides });
  const base = query.type === "alpha_index" ? "/dashboard/library-alpha-indexes" : "/dashboard/library-subject-indexes";
  return `${base}${params.size ? `?${params}` : ""}`;
}

export function subjectIndexItemsHref(
  subjectIndexId: number | string,
  query: SubjectIndexItemsQuery,
  overrides: Partial<SubjectIndexItemsQuery> = {},
): string {
  const next = { ...query, ...overrides };
  const params = new URLSearchParams();
  if (next.search) params.set("item_search", next.search);
  if (next.page !== 1) params.set("item_page", String(next.page));
  if (next.per_page !== DEFAULT_SUBJECT_INDEX_PAGE_SIZE) params.set("item_per_page", String(next.per_page));
  const base = next.type === "alpha_index" ? "/dashboard/library-alpha-indexes" : "/dashboard/library-subject-indexes";
  return `${base}/${encodeURIComponent(String(subjectIndexId))}${params.size ? `?${params}` : ""}`;
}

export function readSubjectIndexId(value: string): string | undefined {
  return /^[1-9]\d*$/.test(value) ? value : undefined;
}
