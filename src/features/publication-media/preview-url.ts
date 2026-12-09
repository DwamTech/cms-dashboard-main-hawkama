// Rewrite rendering only. Persist the canonical Backend URL in content contracts.
export function mediaPreviewUrl<T extends string | null | undefined>(value: T): T {
  if (!value) return value;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return value;
    const match = url.pathname.match(/^\/api\/publication-media\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})(?:\/file\.[a-z0-9]+)?$/i);
    if (match) return ("/api/publication-media/" + match[1]) as T;
  } catch { /* Existing local/blob URLs and legacy public links retain their contract. */ }
  return value;
}
