"use client";
import { displayDigits, withDisplayDigits } from "@/shared/lib/arabic-format";

import Link from "next/link";
import { DashboardWelcome } from "./dashboard-welcome";
import { localTimezone } from "@/shared/lib/local-time";

import { Card, EmptyState, PageSkeleton } from "@/shared/components/ui";
import { useAdminShellNavigation } from "@/shared/components/layout/admin-shell";
import { PageContainer } from "@/shared/components/layout/page-container";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import type {
  ContentViewModuleKey,
  ContentViewsSummary,
} from "@/features/reports/domain/content-views.contracts";
import { formatArabicNumber } from "@/shared/lib/arabic-format";

import styles from "./dashboard-landing-view.module.css";

export type DashboardLandingInsights = {
  generatedAt: string;
  totalContent: number;
  publishedArticles: number | null;
  satisfaction: number | null;
  newUsers: number | null;
  distribution: Array<{ label: string; value: number }>;
  enabledIndicators?: {
    content: boolean;
    articles: boolean;
    feedback: boolean;
  };
};

const moduleIcons: Record<string, string> = {
  "/dashboard/sections": "§",
  "/dashboard/library": "▤",
  "/dashboard/dissertations": "◈",
  "/dashboard/listening": "◖",
  "/dashboard/hadith-cards": "▧",
  "/dashboard/scientific-fatwas": "؟",
  "/dashboard/scientific-videos": "▷",
  "/dashboard/visuals": "▶",
  "/dashboard/gallery-media": "▧",
  "/dashboard/supervisors": "♙",
  "/dashboard/tour-guides": "⌖",
  "/dashboard/settings": "⚙",
};

const contentViewModuleCopy: Record<
  ContentViewModuleKey,
  { label: string; icon: string }
> = {
  articles: {
    label: dashboardCopy.modules.articles.navigation,
    icon: "✎",
  },
  scientific_library: {
    label: dashboardCopy.modules.library.navigation,
    icon: "▤",
  },
  dissertations: {
    label: dashboardCopy.modules.dissertations.navigation,
    icon: "◈",
  },
  listening: {
    label: dashboardCopy.modules.listening.navigation,
    icon: "◖",
  },
  scientific_fatwas: {
    label: dashboardCopy.modules.scientificFatwas.navigation,
    icon: "؟",
  },
  scientific_videos: {
    label: dashboardCopy.modules.scientificVideos.navigation,
    icon: "▷",
  },
  hadith_cards: {
    label: dashboardCopy.modules.hadithCards.navigation,
    icon: "▧",
  },
};

export function DashboardLandingView({
  loading = false,
  insights = null,
  contentViews = null,
  afterQuick = null,
  hero = null,
}: {
  loading?: boolean;
  insights?: DashboardLandingInsights | null;
  contentViews?: ContentViewsSummary | null;
  afterQuick?: React.ReactNode;
  hero?: React.ReactNode;
}) {
  const navigation = useAdminShellNavigation();
  if (loading)
    return (
      <PageContainer>
        <PageSkeleton />
      </PageContainer>
    );
  const quickLinks = navigation.filter(
    (item) => item.href !== "/dashboard" && !item.disabled && !item.external,
  );
  // Navigation already reflects this site's saved modules and the actor's grants.
  const tiles = quickLinks.flatMap((item) =>
    item.children?.some((child) => child.notification)
      ? item.children.filter((child) => !child.disabled && !child.external)
      : [item],
  );

  return (
    <PageContainer header={hero ?? <DashboardWelcome />}>
      <div className={`${styles.stage} ${styles.modernStage}`}>
        <span className={styles.ambientOne} aria-hidden="true" />
        <span className={styles.ambientTwo} aria-hidden="true" />
        <section className={styles.quickSection} aria-labelledby="quick-title">
          <header className={styles.compactHeader}>
            <h2 id="quick-title">الوصول السريع</h2>
          </header>
          {tiles.length > 0 ? (
            <div className={styles.tileGrid}>
              {tiles.map((item) => (
                <Link key={item.href} href={item.href} className={styles.tile}>
                  <span className={styles.tileIcon} aria-hidden="true">
                    {moduleIcons[item.href] ?? "◆"}
                  </span>
                  <span className={styles.tileLabel}>{item.label}</span>
                  {item.notification && item.notification.count > 0 && (
                    <span
                      className={styles.tileBadge}
                      aria-label={`${formatArabicNumber(item.notification.count)} ${item.notification.label}`}
                    >
                      {formatArabicNumber(item.notification.count)}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <Card className={styles.empty ?? ""}>
              <EmptyState
                title="لا توجد وحدات متاحة"
                description="ستظهر هنا وحدات الإدارة التي تملك صلاحية الوصول إليها."
              />
            </Card>
          )}
        </section>
        {afterQuick}
        <ContentViewsPulse summary={contentViews} />
        <DashboardPulse insights={insights} />
      </div>
    </PageContainer>
  );
}

export function ContentViewsPulse({
  summary,
}: {
  summary: ContentViewsSummary | null;
}) {
  if (!summary || summary.modules.length === 0) return null;

  const maxViews = Math.max(
    1,
    ...summary.modules.map((module) => module.views_count),
  );

  return (
    <section
      className={styles.viewsSection}
      aria-labelledby="content-views-title"
    >
      <header className={styles.viewsHeader}>
        <div>
          <span className={styles.sectionEyebrow}>تفاعل الجمهور</span>
          <h2 id="content-views-title">مشاهدات المحتوى</h2>
          <p>
            قراءة مباشرة لإجمالي المشاهدات المسجلة داخل الوحدات المفعّلة في هذا
            المشروع.
          </p>
        </div>
        <div className={styles.viewsTotal}>
          <span aria-hidden="true">◉</span>
          <div>
            <small>إجمالي المشاهدات</small>
            <strong>{formatArabicNumber(summary.total)}</strong>
          </div>
        </div>
      </header>

      <div className={styles.viewsGrid}>
        {summary.modules.map((module) => {
          const copy = contentViewModuleCopy[module.key];
          const percentage = (module.views_count / maxViews) * 100;

          return (
            <article className={styles.viewsCard} key={module.key}>
              <div className={styles.viewsCardHeader}>
                <span aria-hidden="true">{copy.icon}</span>
                <div>
                  <h3>{copy.label}</h3>
                  <small>
                    {formatArabicNumber(module.items_count)} عنصر مسجل
                  </small>
                </div>
              </div>
              <div className={styles.viewsCardValue}>
                <strong>{formatArabicNumber(module.views_count)}</strong>
                <span>مشاهدة</span>
              </div>
              <span className={styles.viewsTrack} aria-hidden="true">
                <span style={{ inlineSize: `${Math.max(2, percentage)}%` }} />
              </span>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function DashboardPulse({
  insights,
}: {
  insights: DashboardLandingInsights | null;
}) {
  if (!insights) {
    return (
      <Card className={styles.analyticsUnavailable ?? ""}>
        <span className={styles.analyticsIcon} aria-hidden="true">
          ↗
        </span>
        <div>
          <h2>مؤشرات الأداء غير متاحة لهذا الحساب</h2>
          <p>
            تحتاج هذه اللوحة إلى صلاحية عرض التقارير، بينما تظل وحدات الإدارة
            المتاحة لك جاهزة للاستخدام.
          </p>
        </div>
      </Card>
    );
  }

  const maxDistribution = Math.max(
    1,
    ...insights.distribution.map((item) => item.value),
  );
  const statistics = [
    {
      enabled: insights.enabledIndicators?.content ?? true,
      label: "إجمالي المحتوى",
      value: formatArabicNumber(insights.totalContent),
      note: "كل الأصول المسجلة",
    },
    {
      enabled: insights.enabledIndicators?.articles ?? true,
      label: `${dashboardCopy.modules.articles.plural} المنشورة`,
      value:
        insights.publishedArticles === null
          ? "—"
          : formatArabicNumber(insights.publishedArticles),
      note: "متاحة للجمهور الآن",
    },
    {
      enabled: insights.enabledIndicators?.feedback ?? true,
      label: "مستوى الرضا",
      value:
        insights.satisfaction === null
          ? "—"
          : displayDigits(
              `${formatArabicNumber(insights.satisfaction, {
                maximumFractionDigits: 1,
              })} / ٥`,
            ),
      note: "من تقييمات المستفيدين",
    },
    {
      enabled: true,
      label: "مستخدمون جدد",
      value:
        insights.newUsers === null
          ? "—"
          : formatArabicNumber(insights.newUsers),
      note: displayDigits("خلال آخر ٣٠ يوماً"),
    },
  ];

  return (
    <section className={styles.analyticsSection} aria-labelledby="pulse-title">
      <header className={styles.analyticsHeader}>
        <div>
          <span className={styles.sectionEyebrow}>قراءة تنفيذية</span>
          <h2 id="pulse-title">نبض المنصة</h2>
          <p>
            {displayDigits(
              " مؤشرات حقيقية محدثة من بيانات المحتوى وتجربة المستفيد خلال آخر ٣٠ يوماً. ",
            )}
          </p>
        </div>
        <div className={styles.analyticsActions}>
          <span>
            آخر تحديث{" "}
            {new Intl.DateTimeFormat(withDisplayDigits("ar-SA"), {
              hour: "numeric",
              minute: "2-digit",
              timeZone: localTimezone,
            }).format(new Date(insights.generatedAt))}
          </span>
          <Link
            href="/dashboard/reports"
            className="ui-button ui-button--secondary ui-focus"
          >
            التقرير الكامل
          </Link>
        </div>
      </header>

      <div className={styles.statisticsGrid}>
        {statistics
          .filter((statistic) => statistic.enabled)
          .map((statistic, index) => (
            <article className={styles.statisticCard} key={statistic.label}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{statistic.value}</strong>
              <div>
                <h3>{statistic.label}</h3>
                <p>{statistic.note}</p>
              </div>
            </article>
          ))}
      </div>

      {insights.distribution.length > 0 && (
        <Card className={styles.distributionCard ?? ""}>
          <div className={styles.distributionIntro}>
            <span>توزيع المحتوى</span>
            <h3>أين يتركز المحتوى؟</h3>
            <p>
              مقارنة سريعة بين أبرز أنواع المحتوى المسجلة حالياً داخل المنصة.
            </p>
          </div>
          <div className={styles.distributionChart}>
            {insights.distribution.map((item) => (
              <div className={styles.chartRow} key={item.label}>
                <div>
                  <span>{item.label}</span>
                  <strong>{formatArabicNumber(item.value)}</strong>
                </div>
                <span className={styles.chartTrack} aria-hidden="true">
                  <span
                    style={
                      {
                        "--chart-value": `${Math.max(
                          3,
                          (item.value / maxDistribution) * 100,
                        )}%`,
                      } as React.CSSProperties
                    }
                  />
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </section>
  );
}
