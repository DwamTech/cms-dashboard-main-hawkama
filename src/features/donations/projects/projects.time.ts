// Wall-clock controls explicitly use Cairo; reject DST gaps/folds instead of
// silently choosing an instant. Unchanged edit timestamps are sent unchanged.
const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo",
  calendar: "iso8601",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
export function cairoWall(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  const p = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}
export function cairoInstant(wall: string): string | null {
  if (!wall) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(wall)
    ? `${wall}:00`
    : wall;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(normalized))
    throw new Error("أدخل تاريخاً ووقتاً صالحين بتوقيت القاهرة.");
  const naive = Date.parse(`${normalized}Z`);
  if (
    !Number.isFinite(naive) ||
    new Date(naive).toISOString().slice(0, 19) !== normalized
  )
    throw new Error("التاريخ غير صالح.");
  const offsets = new Set<number>();
  for (const hours of [-36, -12, 0, 12, 36]) {
    const instant = naive + hours * 3600000;
    offsets.add(
      Date.parse(`${cairoWall(new Date(instant).toISOString())}Z`) - instant,
    );
  }
  const candidates = [...offsets]
    .map((offset) => new Date(naive - offset).toISOString())
    .filter((iso) => cairoWall(iso) === normalized);
  if (candidates.length !== 1)
    throw new Error(
      "هذا الوقت غير موجود أو ملتبس بسبب تغيير التوقيت الصيفي في القاهرة. اختر وقتاً آخر.",
    );
  return candidates[0]!;
}
