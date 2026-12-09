import {
  projectStatuses,
  type ProjectQuery,
} from "../domain/donations.contracts";

export function readProjectQuery(
  raw: Record<string, string | string[] | undefined>,
): ProjectQuery {
  const query: ProjectQuery = {};
  for (const key of [
    "page",
    "per_page",
    "donation_project_category_id",
  ] as const) {
    const value = raw[key];
    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) continue;
    const number = Number(value);
    if (Number.isSafeInteger(number))
      query[key] = key === "per_page" ? Math.min(number, 100) : number;
  }
  if (
    typeof raw.status === "string" &&
    Object.hasOwn(projectStatuses, raw.status)
  )
    query.status = raw.status as keyof typeof projectStatuses;
  if (
    typeof raw.country_code === "string" &&
    /^[a-z]{2}$/i.test(raw.country_code)
  )
    query.country_code = raw.country_code.toUpperCase();
  return query;
}

export function projectsHref(query: ProjectQuery, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, page }))
    if (value !== undefined) params.set(key, String(value));
  return `/dashboard/donations/projects?${params}`;
}
