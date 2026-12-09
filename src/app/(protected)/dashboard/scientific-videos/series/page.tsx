import Link from "next/link";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverApiClient } from "@/core/api/server-api-client";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { Card, HeroSection } from "@/shared/components/ui";

const pagePath = "/dashboard/scientific-videos/series";
const seriesPath = "/admin/scientific-videos/series";

async function authorization() {
  await requireDashboardPermission("visuals.manage");
  await requireDashboardModuleEnabled("scientificVideos");
  return "Bearer " + (await cookies()).get(sessionCookieName)?.value;
}

async function save(id: number | null, form: FormData) {
  "use server";
  const response = await serverApiClient.request(id === null ? seriesPath : seriesPath + "/" + id, {
    method: id === null ? "POST" : "PATCH",
    authorization: await authorization(),
    body: { title: String(form.get("title") ?? ""), is_published: form.get("is_published") === "on" },
    cache: "no-store",
  });
  if (!response.success) throw new Error("تعذّر حفظ السلسلة المرئية.");
  revalidatePath(pagePath);
}

const schema = z.object({
  data: z.array(z.object({ id: z.number().int(), title: z.string(), published_at: z.string().nullable() })),
  last_page: z.number().int(),
});

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const requestedPage = (await searchParams).page;
  const page = typeof requestedPage === "string" && /^[1-9]\d{0,5}$/.test(requestedPage) ? Number(requestedPage) : 1;
  const result = await serverApiClient.request(seriesPath, {
    query: { page }, authorization: await authorization(), responseSchema: schema, cache: "no-store",
  });
  return (
    <PageContainer header={<HeroSection title="السلاسل المرئية" description="أنشئ سلسلة، ثم أضف إليها المواد ورتّبها من نموذج الفيديو." />}>
      <Link href="/dashboard/scientific-videos">العودة للمرئيات</Link>
      {result.success ? <Card>
        <form action={save.bind(null, null)}>
          <label>عنوان السلسلة <input className="ui-input" name="title" required maxLength={255} /></label>
          <label><input type="checkbox" name="is_published" defaultChecked /> نشر السلسلة</label>
          <button type="submit" className="ui-button">إضافة سلسلة</button>
        </form>
        {result.data.data.map(series => <form key={series.id} action={save.bind(null, series.id)}>
          <label>عنوان السلسلة <input className="ui-input" name="title" required maxLength={255} defaultValue={series.title} /></label>
          <label><input type="checkbox" name="is_published" defaultChecked={Boolean(series.published_at)} /> منشورة</label>
          <button type="submit" className="ui-button">حفظ السلسلة</button>
        </form>)}
        <nav aria-label="صفحات السلاسل">
          {page > 1 && <Link href={pagePath + "?page=" + (page - 1)}>السابق</Link>}{" "}
          {page < result.data.last_page && <Link href={pagePath + "?page=" + (page + 1)}>التالي</Link>}
        </nav>
      </Card> : <p role="alert">السلاسل المرئية غير متاحة حاليًا.</p>}
    </PageContainer>
  );
}
