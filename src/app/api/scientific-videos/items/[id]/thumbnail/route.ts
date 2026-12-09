import { createBackendUrl } from "@/core/api/laravel-url";
import { serverEnv } from "@/core/env/server";
import { disabledScientificVideosResponse } from "@/features/scientific-videos/application/scientific-videos-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const disabled = disabledScientificVideosResponse();
  if (disabled) return disabled;
  const id = (await context.params).id;
  const token = createAuthBffRequestContext(request).token;
  if (!token)
    return Response.json({ message: "انتهت الجلسة." }, { status: 401 });
  if (!/^[1-9]\d*$/.test(id) || !serverEnv.BACKEND_API_URL)
    return Response.json({ message: "الصورة غير موجودة." }, { status: 404 });

  let upstream: Response;
  try {
    upstream = await fetch(
      createBackendUrl(
        serverEnv.BACKEND_API_URL,
        `/admin/scientific-videos/items/${id}/thumbnail`,
      ),
      {
        headers: {
          Accept: "image/avif,image/webp,image/png,image/jpeg,image/*",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );
  } catch {
    return Response.json({ message: "تعذّر تحميل الصورة." }, { status: 502 });
  }

  if (upstream.status !== 200 || !upstream.body) {
    return Response.json(
      {
        message:
          upstream.status === 404 ? "الصورة غير موجودة." : "تعذّر تحميل الصورة.",
      },
      { status: upstream.status === 404 ? 404 : 502 },
    );
  }
  const contentType = upstream.headers.get("content-type") || "";
  if (!contentType.startsWith("image/"))
    return Response.json({ message: "نوع الصورة غير صالح." }, { status: 502 });

  const headers = new Headers({
    "content-type": contentType,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  });
  for (const name of ["content-length", "etag", "last-modified"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: 200, headers });
}
