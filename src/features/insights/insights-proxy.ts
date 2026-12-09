import { createBackendUrl } from "@/core/api/laravel-url";

/**
 * Same-origin proxy for the report actions the browser triggers itself:
 * PDF downloads, targets, and the governance requirements matrix.
 * Only the listed routes pass; everything else is a 404.
 */
const ROUTES: Array<[method: string, pattern: RegExp]> = [
  ["GET", /^pdf$/],
  ["PUT", /^settings$/],
  ["GET", /^governance-requirements$/],
  ["POST", /^governance-requirements$/],
  ["POST", /^governance-requirements\/(reorder|suggested)$/],
  ["PUT", /^governance-requirements\/[1-9]\d*$/],
  ["DELETE", /^governance-requirements\/[1-9]\d*$/],
];

const headers = { "cache-control": "private, no-store", vary: "Cookie" };
const fail = (status: number, message: string, errors?: unknown) =>
  Response.json(
    { message, ...(errors ? { errors } : {}) },
    { status, headers },
  );

export async function proxyInsights(
  request: Request,
  path: string[],
  token: string | undefined,
  dependencies: { backendApiUrl: string | undefined; fetch: typeof fetch },
): Promise<Response> {
  if (!token) return fail(401, "انتهت الجلسة. سجّل الدخول مرة أخرى.");
  const route = path.join("/");
  if (
    !ROUTES.some(
      ([method, pattern]) => method === request.method && pattern.test(route),
    )
  )
    return fail(404, "غير موجود.");
  if (!dependencies.backendApiUrl) return fail(503, "الخدمة غير متاحة.");

  const url = createBackendUrl(
    dependencies.backendApiUrl,
    `/admin/insights/${route}`,
  );
  if (route === "pdf") {
    const params = new URL(request.url).searchParams;
    for (const key of ["date_from", "date_to", "compare", "domain"]) {
      const value = params.get(key);
      if (value && /^[A-Za-z0-9_-]{1,20}$/.test(value))
        url.searchParams.set(key, value);
    }
  }
  const body =
    request.method === "GET" || request.method === "DELETE"
      ? undefined
      : await request.text();
  try {
    const upstream = await dependencies.fetch(url, {
      method: request.method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: route === "pdf" ? "application/pdf" : "application/json",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body } : {}),
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    });
    const type = upstream.headers.get("content-type") ?? "";
    if (route === "pdf") {
      if (!upstream.ok || !type.includes("application/pdf"))
        return fail(
          [401, 403, 404, 422, 429].includes(upstream.status)
            ? upstream.status
            : 502,
          upstream.status === 429
            ? "طلبات كثيرة. انتظر دقيقة ثم حاول مرة أخرى."
            : "تعذر إنشاء ملف التقرير.",
        );
      return new Response(upstream.body, {
        headers: {
          ...headers,
          "content-type": "application/pdf",
          "x-content-type-options": "nosniff",
          // Keep the backend's descriptive name (report-support-20261001-20261031.pdf).
          "content-disposition": /^attachment; filename=[\w".-]+$/.test(
            upstream.headers.get("content-disposition") ?? "",
          )
            ? upstream.headers.get("content-disposition")!
            : 'attachment; filename="report.pdf"',
        },
      });
    }
    const payload: unknown = type.includes("application/json")
      ? await upstream.json().catch(() => null)
      : null;
    if (!upstream.ok) {
      const data = (payload ?? {}) as { message?: string; errors?: unknown };
      return fail(
        [401, 403, 404, 422].includes(upstream.status) ? upstream.status : 502,
        upstream.status === 403
          ? "لا تملك صلاحية تنفيذ هذه العملية."
          : upstream.status === 422
            ? (data.message ?? "راجع القيم المدخلة.")
            : "تعذر إكمال العملية.",
        upstream.status === 422 ? data.errors : undefined,
      );
    }
    return Response.json(payload ?? {}, { status: upstream.status, headers });
  } catch {
    return fail(502, "تعذر الاتصال بالخادم.");
  }
}
