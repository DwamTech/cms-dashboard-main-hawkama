import Link from "next/link";
import { notFound } from "next/navigation";
import { PageContainer } from "@/shared/components/layout/page-container";
import { Card, HeroSection } from "@/shared/components/ui";
import { getDiscussion, listDiscussions, type PublicationKind } from "@/features/hadith-discussions/hadith-discussions.server";
import { HadithDiscussionForm } from "@/features/hadith-discussions/hadith-discussion-form";

export type PublicationQuery = { edit?: string; search?: string; page?: string };

export async function ScientificPublicationPage({ kind, searchParams }: { kind: PublicationKind; searchParams: Promise<PublicationQuery> }) {
  const ijazah = kind === "ijazat";
  const title = ijazah ? "الإجازات" : "المذاكرات الحديثية";
  const base = "/dashboard/" + kind;
  const url = (search: string, page: number) => base + "?" + new URLSearchParams({ search, page: String(page) });
  const query = await searchParams;
  const search = typeof query.search === "string" ? query.search.slice(0, 120) : "";
  const page = typeof query.page === "string" && /^[1-9]\d{0,5}$/.test(query.page) ? Number(query.page) : 1;
  const result = await listDiscussions(kind, search, page);
  const header = <HeroSection title={title} description={ijazah ? "إدارة نصوص الإجازات ومستنداتها ومقاطعها." : "إدارة المذاكرات العلمية وتصنيفاتها ومرفقاتها."} />;

  if (!result.success) return <PageContainer header={header}><p role="alert">{ijazah ? "تعذّر تحميل الإجازات." : "تعذّر تحميل المذاكرات."}</p></PageContainer>;
  if (query.edit === "new") return <PageContainer header={header}><Link href={base}>{title}</Link><HadithDiscussionForm kind={kind} classifications={result.data.classifications} /></PageContainer>;
  if (query.edit) {
    if (typeof query.edit !== "string" || !/^[1-9]\d{0,12}$/.test(query.edit)) notFound();
    const selected = await getDiscussion(kind, Number(query.edit));
    if (!selected.success && selected.error.status === 404) notFound();
    return <PageContainer header={header}>
      <Link href={base}>{title}</Link>
      {selected.success ? <HadithDiscussionForm key={kind + "-" + selected.data.data.id} kind={kind} initial={selected.data.data} classifications={result.data.classifications} /> : <p role="alert">{ijazah ? "تعذّر تحميل الإجازة." : "تعذّر تحميل المذاكرة."}</p>}
    </PageContainer>;
  }
  return (
    <PageContainer header={header}>
      <Card>
        <Link href={base + "?edit=new"} className="ui-button">{ijazah ? "إضافة إجازة" : "إضافة مذاكرة"}</Link>
        <form action={base}>
          <label>البحث بالعنوان <input className="ui-input" name="search" defaultValue={search} maxLength={120} /></label>
          <button type="submit" className="ui-button">بحث</button>
        </form>
        {result.data.data.length ? <ul>
          {result.data.data.map(item => <li key={item.id}>
            <Link href={base + "?edit=" + item.id}>{item.title}</Link> {item.classification && (" · " + item.classification)} · {item.status === "published" ? "منشورة" : "مسودة"}
          </li>)}
        </ul> : <p>لا توجد نتائج مطابقة.</p>}
        <nav aria-label="صفحات القائمة">
          {page > 1 && <Link href={url(search, page - 1)}>السابق</Link>}{" "}
          {page < result.data.last_page && <Link href={url(search, page + 1)}>التالي</Link>}
        </nav>
      </Card>
    </PageContainer>
  );
}
