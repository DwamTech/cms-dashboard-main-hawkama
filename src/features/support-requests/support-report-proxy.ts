import { createBackendUrl } from "@/core/api/laravel-url";
import { supportRequestQuerySchema } from "./support-requests.contracts";

export async function proxySupportReport(
  request: Request,
  path: string[],
  token: string | undefined,
  dependencies: { backendApiUrl: string | undefined; fetch: typeof fetch },
): Promise<Response> {
  const headers = {
    "cache-control": "private, no-store, max-age=0",
    vary: "Cookie",
  };
  const failure = (status: number) =>
    Response.json(
      {
        message: status === 422 ? "الفلاتر غير صالحة." : "تعذر تحميل التقرير.",
      },
      { status, headers },
    );
  if (!token) return failure(401);
  const route = path.join("/");
  if (
    !/^(stats|(individual|institutional)\/(export|[1-9]\d*\/pdf))$/.test(route)
  )
    return failure(404);
  const params = new URL(request.url).searchParams;
  const query = supportRequestQuerySchema.safeParse(Object.fromEntries(params));
  if (!query.success) return failure(422);
  const format = params.get("format") ?? "summary";
  if (route.endsWith("/export") && !["summary", "detailed"].includes(format))
    return failure(422);
  if (!dependencies.backendApiUrl) return failure(503);
  const url = createBackendUrl(
    dependencies.backendApiUrl,
    `/admin/support-reports/${route}`,
  );
  for (const [key, value] of Object.entries(query.data))
    if (
      value !== undefined &&
      value !== "" &&
      key !== "page" &&
      key !== "per_page"
    )
      url.searchParams.set(key, String(value));
  if (route.endsWith("/export")) url.searchParams.set("format", format);
  try {
    const upstream = await dependencies.fetch(url, {
      headers: {
        authorization: `Bearer ${token}`,
        accept: route === "stats" ? "application/json" : "application/pdf",
      },
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    });
    if (!upstream.ok)
      return failure(
        [401, 403, 404, 422].includes(upstream.status) ? upstream.status : 502,
      );
    const type = upstream.headers.get("content-type") ?? "";
    if (
      !type.includes(route === "stats" ? "application/json" : "application/pdf")
    )
      return failure(502);
    return new Response(upstream.body, {
      headers: {
        ...headers,
        "content-type": type,
        "x-content-type-options": "nosniff",
        ...(route === "stats"
          ? {}
          : {
              "content-disposition": `attachment; filename="support-${route.split("/")[0]}.pdf"`,
            }),
      },
    });
  } catch {
    return failure(502);
  }
}
