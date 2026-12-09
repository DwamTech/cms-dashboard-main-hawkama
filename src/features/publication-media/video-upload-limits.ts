// Binary units, matching Laravel's KiB file limits.
export const touristMeccaVideoMaxBytes = 3 * 1024 * 1024 * 1024;
export const sharedVideoMaxBytes = 1024 * 1024 * 1024;

export function videoMaxBytes(touristMecca: boolean): number {
  return touristMecca ? touristMeccaVideoMaxBytes : sharedVideoMaxBytes;
}

export function retryDelay(response: XMLHttpRequest, attempt: number): Promise<void> {
  const retryAfter = Number(response.getResponseHeader?.("Retry-After"));
  const milliseconds = response.status === 429
    ? Math.min(120, retryAfter > 0 ? retryAfter : 60) * 1000
    : Math.min(8000, 1000 * 2 ** attempt);
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}
