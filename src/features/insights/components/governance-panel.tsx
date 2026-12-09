"use client";

import { useMemo, useState } from "react";

import { Button } from "@/shared/components/ui/primitives";
import { ConfirmDialog, Dialog } from "@/shared/components/ui/overlays";
import { Select } from "@/shared/components/ui/forms";
import { formatArabicNumber } from "@/shared/lib/arabic-format";

import {
  requirementStatusLabels,
  requirementStatuses,
  type DomainData,
  type Requirement,
  type RequirementStatus,
} from "../insights.contracts";
import { BarList, Gauge, bucketLabel } from "./charts";
import { AttentionList, Card, KpiGrid } from "./panels";
import styles from "./insights.module.css";

type Draft = {
  title: string;
  category: string;
  status: RequirementStatus;
  owner: string;
  evidence_url: string;
  last_reviewed_at: string;
  next_review_at: string;
  notes: string;
};

const emptyDraft: Draft = {
  title: "",
  category: "",
  status: "missing",
  owner: "",
  evidence_url: "",
  last_reviewed_at: "",
  next_review_at: "",
  notes: "",
};

const toDraft = (item: Requirement): Draft => ({
  title: item.title,
  category: item.category ?? "",
  status: item.status,
  owner: item.owner ?? "",
  evidence_url: item.evidence_url ?? "",
  last_reviewed_at: item.last_reviewed_at ?? "",
  next_review_at: item.next_review_at ?? "",
  notes: item.notes ?? "",
});

const statusOptions = requirementStatuses.map((status) => ({
  value: status,
  label: requirementStatusLabels[status],
}));

async function call<T>(
  path: string,
  method: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`/api/insights/${path}`, {
    method,
    credentials: "same-origin",
    headers: body === undefined ? {} : { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = (await response.json().catch(() => null)) as {
    message?: string;
    errors?: Record<string, string[]>;
  } | null;
  if (!response.ok) {
    const first = payload?.errors && Object.values(payload.errors)[0]?.[0];
    throw new Error(first ?? payload?.message ?? "تعذر حفظ التغيير.");
  }
  return payload as T;
}

export function GovernancePanel({
  data,
  canEdit,
  onChanged,
}: {
  data: DomainData<"governance">;
  canEdit: boolean;
  onChanged: () => void;
}) {
  const [items, setItems] = useState<Requirement[]>(data.requirements);
  const [filter, setFilter] = useState<RequirementStatus | "all" | "overdue">(
    "all",
  );
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Requirement | "new">();
  const [deleting, setDeleting] = useState<Requirement>();
  const [busy, setBusy] = useState<number | "bulk">();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Fresh server data (after router.refresh) replaces the local copy.
  const [source, setSource] = useState(data.requirements);
  if (source !== data.requirements) {
    setSource(data.requirements);
    setItems(data.requirements);
  }

  const score = data.kpis.find((kpi) => kpi.key === "score")?.value ?? null;
  const counts = useMemo(() => {
    const map: Record<string, number> = { all: items.length, overdue: 0 };
    for (const item of items) {
      map[item.status] = (map[item.status] ?? 0) + 1;
      if (item.review_overdue) map.overdue = (map.overdue ?? 0) + 1;
    }
    return map;
  }, [items]);

  const visible = items.filter((item) => {
    if (
      filter === "overdue"
        ? !item.review_overdue
        : filter !== "all" && item.status !== filter
    )
      return false;
    const q = search.trim();
    return (
      !q ||
      item.title.includes(q) ||
      (item.category ?? "").includes(q) ||
      (item.owner ?? "").includes(q)
    );
  });
  const groups = visible.reduce<
    Array<{ category: string; rows: Requirement[] }>
  >((list, item) => {
    const category = item.category || "أخرى";
    const group = list.find((entry) => entry.category === category);
    if (group) group.rows.push(item);
    else list.push({ category, rows: [item] });
    return list;
  }, []);

  function done(message: string) {
    setNotice(message);
    setError("");
    onChanged();
  }

  async function quickUpdate(item: Requirement, patch: Partial<Draft>) {
    setBusy(item.id);
    setNotice("");
    setError("");
    try {
      const result = await call<{ data: Requirement }>(
        `governance-requirements/${item.id}`,
        "PUT",
        patch,
      );
      setItems((list) =>
        list.map((row) => (row.id === item.id ? result.data : row)),
      );
      done(`تم تحديث «${item.title}».`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر الحفظ.");
    } finally {
      setBusy(undefined);
    }
  }

  async function move(item: Requirement, direction: -1 | 1) {
    const index = items.findIndex((row) => row.id === item.id);
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target]!, next[index]!];
    setItems(next);
    setBusy(item.id);
    try {
      const result = await call<{ data: Requirement[] }>(
        "governance-requirements/reorder",
        "POST",
        {
          ids: next.map((row) => row.id),
        },
      );
      setItems(result.data);
      onChanged();
    } catch (reason) {
      setItems(items);
      setError(
        reason instanceof Error ? reason.message : "تعذر تغيير الترتيب.",
      );
    } finally {
      setBusy(undefined);
    }
  }

  async function addSuggested() {
    setBusy("bulk");
    setNotice("");
    setError("");
    try {
      const result = await call<{ message: string }>(
        "governance-requirements/suggested",
        "POST",
        {},
      );
      const list = await call<{ data: Requirement[] }>(
        "governance-requirements",
        "GET",
      );
      setItems(list.data);
      done(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر الإضافة.");
    } finally {
      setBusy(undefined);
    }
  }

  async function remove(item: Requirement) {
    setBusy(item.id);
    try {
      await call("governance-requirements/" + item.id, "DELETE");
      setItems((list) => list.filter((row) => row.id !== item.id));
      setDeleting(undefined);
      done(`تم حذف «${item.title}».`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر الحذف.");
    } finally {
      setBusy(undefined);
    }
  }

  const filters: Array<{ key: typeof filter; label: string }> = [
    { key: "all", label: "الكل" },
    ...requirementStatuses.map((status) => ({
      key: status,
      label: requirementStatusLabels[status],
    })),
    { key: "overdue", label: "تجاوز موعد المراجعة" },
  ];

  return (
    <div className={styles.stack}>
      <div className={styles.satisfactionHead}>
        <Gauge
          value={score}
          target={100}
          label="نسبة استيفاء متطلبات الحوكمة"
        />
        <KpiGrid kpis={data.kpis.filter((kpi) => kpi.key !== "score")} />
      </div>
      {data.attention.length > 0 && (
        <Card title="يحتاج انتباه الإدارة" wide>
          <AttentionList items={data.attention} />
        </Card>
      )}

      <div className={styles.grid}>
        <Card
          title="الاستيفاء حسب المحور"
          subtitle="نسبة المنشور من المتطلبات المنطبقة"
        >
          {data.categories.length ? (
            <ul className={styles.progressList}>
              {data.categories.map((row) => (
                <li key={row.label}>
                  <span>{row.label}</span>
                  <span className={styles.progressTrack} aria-hidden="true">
                    <i
                      style={{
                        inlineSize: `${Math.max(2, row.percent ?? 0)}%`,
                      }}
                    />
                  </span>
                  <b>
                    {formatArabicNumber(row.published)}/
                    {formatArabicNumber(row.total)}
                  </b>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>لا توجد متطلبات بعد.</p>
          )}
        </Card>
        <Card title="حالة المتطلبات">
          <BarList rows={data.status_distribution} />
        </Card>
        <Card title="صفحات الحوكمة على الموقع">
          <dl className={styles.facts}>
            <div>
              <dt>منشورة</dt>
              <dd>
                {formatArabicNumber(data.pages.published)} من{" "}
                {formatArabicNumber(data.pages.total)}
              </dd>
            </div>
            <div>
              <dt>وثائق وكتب</dt>
              <dd>{formatArabicNumber(data.pages.documents)}</dd>
            </div>
            <div>
              <dt>حُدّثت في الفترة</dt>
              <dd>{formatArabicNumber(data.pages.updated_in_period)}</dd>
            </div>
            <div>
              <dt>آخر تحديث</dt>
              <dd>
                {data.pages.last_updated
                  ? bucketLabel(data.pages.last_updated.slice(0, 10), true)
                  : "—"}
              </dd>
            </div>
          </dl>
        </Card>
        <Card title="مواعيد المراجعة القادمة" subtitle="خلال 30 يومًا">
          {data.upcoming.length ? (
            <ul className={styles.dueList}>
              {data.upcoming.map((item) => (
                <li key={item.id}>
                  <span>{item.title}</span>
                  <time>
                    {item.next_review_at &&
                      bucketLabel(item.next_review_at, true)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>لا مراجعات مجدولة قريبًا.</p>
          )}
        </Card>
      </div>

      <section className={styles.matrix} aria-labelledby="gov-matrix">
        <header className={styles.matrixHead}>
          <div>
            <h2 id="gov-matrix">مصفوفة متطلبات الحوكمة والإفصاح</h2>
            <p>
              سجل ما هو مطلوب من الجمعية أو الوقف، وحالته، والمسؤول عنه، ورابط
              إثباته المنشور. القائمة المقترحة استرشادية ويمكن تعديلها بالكامل
              لتطابق ما تطلبه جهة الإشراف.
            </p>
          </div>
          {canEdit && (
            <div className={styles.matrixActions}>
              <Button
                variant="secondary"
                loading={busy === "bulk"}
                onClick={() => void addSuggested()}
              >
                إضافة المتطلبات المقترحة
              </Button>
              <Button onClick={() => setEditing("new")}>متطلب جديد</Button>
            </div>
          )}
        </header>

        {notice && (
          <p className={styles.successNotice} role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}

        <div className={styles.matrixTools}>
          <div
            className={styles.chips}
            role="group"
            aria-label="تصفية حسب الحالة"
          >
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={filter === item.key}
                onClick={() => setFilter(item.key)}
                disabled={!counts[item.key] && item.key !== "all"}
              >
                {item.label}
                <b>{formatArabicNumber(counts[item.key] ?? 0)}</b>
              </button>
            ))}
          </div>
          <input
            type="search"
            className={styles.search}
            placeholder="ابحث بالاسم أو المحور أو المسؤول"
            aria-label="بحث في المتطلبات"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {groups.length === 0 ? (
          <p className={styles.empty}>
            {items.length
              ? "لا متطلبات تطابق التصفية."
              : "لم تُضف متطلبات بعد. ابدأ بالقائمة المقترحة أو أضف متطلبًا."}
          </p>
        ) : (
          groups.map((group) => (
            <div key={group.category} className={styles.matrixGroup}>
              <h3>
                {group.category}
                <small>{formatArabicNumber(group.rows.length)}</small>
              </h3>
              <ul>
                {group.rows.map((item) => (
                  <li
                    key={item.id}
                    className={`${styles.reqRow} ${styles[`req_${item.status}`] ?? ""}`}
                  >
                    <div className={styles.reqMain}>
                      <strong>{item.title}</strong>
                      <span className={styles.reqMeta}>
                        {item.owner && <span>المسؤول: {item.owner}</span>}
                        {item.next_review_at && (
                          <span
                            className={
                              item.review_overdue ? styles.overdue : undefined
                            }
                          >
                            {item.review_overdue
                              ? "تجاوز موعد المراجعة: "
                              : "المراجعة القادمة: "}
                            {bucketLabel(item.next_review_at, true)}
                          </span>
                        )}
                        {item.evidence_url && (
                          <a
                            href={item.evidence_url}
                            target="_blank"
                            rel="noreferrer noopener"
                          >
                            رابط الإثبات ↗
                          </a>
                        )}
                        {!item.evidence_url && item.status === "published" && (
                          <span className={styles.overdue}>
                            منشور بلا رابط إثبات
                          </span>
                        )}
                      </span>
                    </div>
                    {canEdit ? (
                      <div className={styles.reqActions}>
                        <Select
                          value={item.status}
                          aria-label={`حالة ${item.title}`}
                          options={statusOptions}
                          disabled={busy !== undefined}
                          className={styles.reqStatus}
                          onValueChange={(value) =>
                            value !== item.status &&
                            void quickUpdate(item, {
                              status: value as RequirementStatus,
                            })
                          }
                        />
                        <button
                          type="button"
                          className={styles.iconBtn}
                          aria-label={`نقل ${item.title} لأعلى`}
                          disabled={busy !== undefined}
                          onClick={() => void move(item, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className={styles.iconBtn}
                          aria-label={`نقل ${item.title} لأسفل`}
                          disabled={busy !== undefined}
                          onClick={() => void move(item, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className={styles.textBtn}
                          onClick={() => setEditing(item)}
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          className={`${styles.textBtn} ${styles.dangerText}`}
                          onClick={() => setDeleting(item)}
                        >
                          حذف
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`${styles.statusPill} ${styles[`pill_${item.status}`] ?? ""}`}
                      >
                        {item.status_label}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      {canEdit && editing && (
        <RequirementDialog
          item={editing === "new" ? undefined : editing}
          categories={[
            ...new Set(
              items
                .map((item) => item.category)
                .filter((c): c is string => Boolean(c)),
            ),
          ]}
          onClose={() => setEditing(undefined)}
          onSaved={(saved, created) => {
            setItems((list) =>
              created
                ? [...list, saved]
                : list.map((row) => (row.id === saved.id ? saved : row)),
            );
            setEditing(undefined);
            done(
              created ? `أُضيف «${saved.title}».` : `تم حفظ «${saved.title}».`,
            );
          }}
        />
      )}
      {canEdit && (
        <ConfirmDialog
          open={Boolean(deleting)}
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title="حذف المتطلب"
          confirmLabel="حذف"
          destructive
          confirmLoading={busy === deleting?.id}
          onConfirm={() => deleting && void remove(deleting)}
        >
          سيُحذف «{deleting?.title}» من مصفوفة الحوكمة ولن يُحتسب في النسبة. لا
          يمكن التراجع.
        </ConfirmDialog>
      )}
    </div>
  );
}

function RequirementDialog({
  item,
  categories,
  onClose,
  onSaved,
}: {
  item: Requirement | undefined;
  categories: string[];
  onClose: () => void;
  onSaved: (item: Requirement, created: boolean) => void;
}) {
  const [draft, setDraft] = useState<Draft>(item ? toDraft(item) : emptyDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof Draft) => (event: { target: { value: string } }) =>
    setDraft((current) => ({ ...current, [key]: event.target.value }));

  async function save() {
    if (!draft.title.trim()) {
      setError("اكتب اسم المتطلب.");
      return;
    }
    setSaving(true);
    setError("");
    const body = Object.fromEntries(
      Object.entries(draft).map(([key, value]) => [
        key,
        key === "status" || value.trim() ? value.trim() : null,
      ]),
    );
    try {
      const result = item
        ? await call<{ data: Requirement }>(
            `governance-requirements/${item.id}`,
            "PUT",
            body,
          )
        : await call<{ data: Requirement }>(
            "governance-requirements",
            "POST",
            body,
          );
      onSaved(result.data, !item);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر الحفظ.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      size="wide"
      onOpenChange={(open) => !open && onClose()}
      title={item ? "تعديل متطلب حوكمة" : "متطلب حوكمة جديد"}
      footer={
        <div className={styles.dialogFooter}>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button loading={saving} onClick={() => void save()}>
            حفظ
          </Button>
        </div>
      }
    >
      <form
        className={styles.reqForm}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <label className={styles.span2}>
          <span>اسم المتطلب *</span>
          <input
            value={draft.title}
            onChange={set("title")}
            maxLength={255}
            required
          />
        </label>
        <label>
          <span>المحور</span>
          <input
            value={draft.category}
            onChange={set("category")}
            list="gov-categories"
            maxLength={80}
          />
          <datalist id="gov-categories">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </label>
        <label>
          <span>الحالة</span>
          <Select
            value={draft.status}
            aria-label="الحالة"
            options={statusOptions}
            onValueChange={(value) =>
              setDraft((current) => ({
                ...current,
                status: value as RequirementStatus,
              }))
            }
          />
        </label>
        <label>
          <span>المسؤول</span>
          <input
            value={draft.owner}
            onChange={set("owner")}
            maxLength={120}
            placeholder="مثال: المدير التنفيذي"
          />
        </label>
        <label>
          <span>رابط الإثبات المنشور</span>
          <input
            type="url"
            dir="ltr"
            value={draft.evidence_url}
            onChange={set("evidence_url")}
            placeholder="https://"
            maxLength={500}
          />
        </label>
        <label>
          <span>آخر مراجعة</span>
          <input
            type="date"
            value={draft.last_reviewed_at}
            onChange={set("last_reviewed_at")}
          />
        </label>
        <label>
          <span>المراجعة القادمة</span>
          <input
            type="date"
            value={draft.next_review_at}
            onChange={set("next_review_at")}
          />
        </label>
        <label className={styles.span2}>
          <span>ملاحظات</span>
          <textarea
            rows={3}
            value={draft.notes}
            onChange={set("notes")}
            maxLength={2000}
          />
        </label>
        <button type="submit" hidden />
      </form>
      {error && (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
