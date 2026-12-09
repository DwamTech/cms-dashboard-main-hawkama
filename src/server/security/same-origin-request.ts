import { verifyRequestOrigin } from "./origin-verification";

/** Enforces Origin on cookie-authenticated BFF mutations before any Laravel call. */
export function isSameOriginMutation(
  request: Request,
  canonicalOrigin?: string,
): boolean {
  const configuredOrigin =
    canonicalOrigin ??
    (process.env.NODE_ENV === "production"
      ? process.env.DASHBOARD_ORIGIN
      : undefined);

  return verifyRequestOrigin(request.headers.get("origin"), {
    requestOrigin: configuredOrigin ?? new URL(request.url).origin,
  }).ok;
}
