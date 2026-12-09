import { localToday } from "@/shared/lib/local-time";

/** Report periods: presets resolved in local time, kept in the URL as from/to. */
export const periodPresets = [
  { key: "7d", label: "آخر 7 أيام" },
  { key: "30d", label: "آخر 30 يومًا" },
  { key: "90d", label: "آخر 90 يومًا" },
  { key: "month", label: "هذا الشهر" },
  { key: "quarter", label: "هذا الربع" },
  { key: "year", label: "هذا العام" },
  { key: "12m", label: "آخر 12 شهرًا" },
  { key: "last_year", label: "العام الماضي" },
  { key: "custom", label: "فترة مخصصة" },
] as const;
export type PresetKey = (typeof periodPresets)[number]["key"];

const iso = (date: Date) => date.toISOString().slice(0, 10);
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));

export { localToday };

export function resolvePreset(
  preset: Exclude<PresetKey, "custom">,
  today: string = localToday(),
): { from: string; to: string } {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const end = utc(y, m - 1, d);
  const back = (days: number) => iso(utc(y, m - 1, d - days));
  switch (preset) {
    case "7d":
      return { from: back(6), to: iso(end) };
    case "30d":
      return { from: back(29), to: iso(end) };
    case "90d":
      return { from: back(89), to: iso(end) };
    case "month":
      return { from: iso(utc(y, m - 1, 1)), to: iso(end) };
    case "quarter":
      return {
        from: iso(utc(y, Math.floor((m - 1) / 3) * 3, 1)),
        to: iso(end),
      };
    case "year":
      return { from: iso(utc(y, 0, 1)), to: iso(end) };
    case "12m":
      return { from: iso(utc(y - 1, m - 1, d + 1)), to: iso(end) };
    case "last_year":
      return { from: iso(utc(y - 1, 0, 1)), to: iso(utc(y - 1, 11, 31)) };
  }
}

const isDate = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value));

export type ReportQuery = {
  preset: PresetKey;
  from: string;
  to: string;
  compare: boolean;
};

/** Safe query from the URL: unknown or broken values fall back to the last 30 days. */
export function normalizeQuery(
  params: Record<string, string | string[] | undefined>,
  today: string = localToday(),
): ReportQuery {
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const compare = one("compare") !== "0";
  const preset = periodPresets.find((item) => item.key === one("preset"))?.key;
  const from = one("from");
  const to = one("to");
  if (preset === "custom" && isDate(from) && isDate(to) && from <= to)
    return { preset, from, to, compare };
  const key = preset && preset !== "custom" ? preset : "30d";
  return { preset: key, ...resolvePreset(key, today), compare };
}
