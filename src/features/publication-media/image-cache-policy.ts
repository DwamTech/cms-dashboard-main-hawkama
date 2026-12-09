// Do not let a guessed optimizer URL cache an authenticated or revocable asset.
export function isPublicationMediaImageRequest(value: string | null): boolean {
  if (value === null) return false;
  for (let index = 0; index < 5; index++) {
    if (/\/publication-media(?:\/|$)/i.test(value)) return true;
    try { const decoded = decodeURIComponent(value); if (decoded === value) break; value = decoded; }
    catch { break; }
  }
  return false;
}
