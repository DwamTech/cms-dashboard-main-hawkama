"use client";

import { useEffect, useMemo, useState } from "react";

import { Button, Skeleton } from "@/shared/components/ui/primitives";
import { ErrorState } from "@/shared/components/ui/feedback";
import { displayDigits } from "@/shared/lib/arabic-format";

import {
  checkField,
  contactFamilies,
  contactFields,
  sanitize,
  type ContactFamily,
  type ContactField,
  type FieldCheck,
} from "../contact-fields";
import {
  businessSettingsSchema,
  phoneSettingsSchema,
  socialSettingsSchema,
  type SiteContact,
} from "../settings.contracts";
import {
  getContact,
  SettingsClientError,
  updateContactFamily,
} from "../settings.client";
import styles from "./contact-settings.module.css";

type Values = Record<string, string>;

const familyContracts = {
  social: socialSettingsSchema,
  phones: phoneSettingsSchema,
  business: businessSettingsSchema,
};

const allKeys = new Set(contactFields.map((field) => field.key));

/** Only the editable fields (the API also returns read-only aliases such as `whatsapp`). */
function pickValues(source: Record<string, unknown> | undefined): Values {
  const values = Object.fromEntries(
    Object.entries(source ?? {})
      .filter(([key]) => allKeys.has(key))
      .map(([key, value]) => [key, typeof value === "string" ? value : ""]),
  );
  if (source?.telegram_channels_text !== undefined)
    values.telegram =
      typeof source.telegram_channels_text === "string"
        ? source.telegram_channels_text
        : "";
  return values;
}

function valuesFromContact(contact: SiteContact): Values {
  return {
    ...Object.fromEntries(contactFields.map((field) => [field.key, ""])),
    ...pickValues({
      ...contact.social,
      telegram_channels_text: contact.telegram_channels_text,
    }),
    ...pickValues(contact.phones),
    ...pickValues(contact.business_details),
  };
}

const norm = (value: string | undefined) => sanitize(value ?? "").trim();
const inputId = (key: string) => `contact-${key}`;
const count = (n: number) => displayDigits(String(n));

/**
 * Site contact settings: one page, one save. Every field is checked as the
 * admin leaves it (and again before saving): the problem shows under the field
 * itself, in words, with the value that will be stored when it is right.
 */
export function ContactSettings({
  emailManagementEnabled = false,
}: {
  emailManagementEnabled?: boolean;
}) {
  const [saved, setSaved] = useState<Values>({});
  const [values, setValues] = useState<Values>({});
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [supportsTelegramChannels, setSupportsTelegramChannels] =
    useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");

  const fields = useMemo(
    () =>
      contactFields
        .filter((field) => field.key !== "mail_url" || emailManagementEnabled)
        .map((field): ContactField =>
          field.key === "telegram" && supportsTelegramChannels
            ? {
                ...field,
                kind: "telegram",
                placeholder: "https://t.me/example | اسم القناة",
              }
            : field,
        ),
    [emailManagementEnabled, supportsTelegramChannels],
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const result = await getContact(controller.signal);
        if (!active) return;
        const initial = valuesFromContact(result);
        setSupportsTelegramChannels(
          result.telegram_channels_text !== undefined,
        );
        setSaved(initial);
        setValues(initial);
      } catch (reason) {
        if (!active) return;
        setLoadError(
          reason instanceof Error ? reason.message : "تعذر تحميل البيانات.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const checks = useMemo(
    () =>
      Object.fromEntries(
        fields.map((field) => [
          field.key,
          checkField(field, values[field.key] ?? ""),
        ]),
      ) as Record<string, FieldCheck>,
    [fields, values],
  );
  const dirtyKeys = fields
    .filter((field) => norm(values[field.key]) !== norm(saved[field.key]))
    .map((field) => field.key);
  const dirty = dirtyKeys.length > 0;

  /** The message under a field: the server's word wins, then the instant check once the field was left. */
  const errorFor = (key: string): string | undefined => {
    if (serverErrors[key]) return serverErrors[key];
    const check = checks[key];
    return touched.has(key) && check?.state === "invalid"
      ? check.message
      : undefined;
  };
  const problems = fields
    .map((field) => ({ field, message: errorFor(field.key) }))
    .filter((item): item is { field: ContactField; message: string } =>
      Boolean(item.message),
    );

  // Leaving the page with unsaved edits asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change(key: string, raw: string) {
    // Invisible direction marks from copy/paste are dropped as they arrive.
    const value = raw.replace(/\p{Cf}+/gu, "");
    setValues((current) => ({ ...current, [key]: value }));
    setNotice("");
    if (serverErrors[key])
      setServerErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
  }

  function leave(key: string) {
    setTouched((current) =>
      current.has(key) ? current : new Set(current).add(key),
    );
  }

  function focusField(key: string) {
    const element = document.getElementById(inputId(key));
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
    element?.focus({ preventScroll: true });
  }

  function discard() {
    setValues(saved);
    setTouched(new Set());
    setServerErrors({});
    setFailure("");
    setNotice("");
  }

  async function save() {
    setNotice("");
    setFailure("");
    setTouched((current) => new Set([...current, ...dirtyKeys]));
    const invalid = dirtyKeys.filter((key) => checks[key]?.state === "invalid");
    if (invalid.length) {
      setFailure(
        invalid.length === 1
          ? "فيه حقل محتاج تصحيح قبل الحفظ."
          : `فيه ${count(invalid.length)} حقول محتاجة تصحيح قبل الحفظ.`,
      );
      focusField(invalid[0]!);
      return;
    }

    setSaving(true);
    const families = contactFamilies
      .map((family) => family.key)
      .filter((family) =>
        fields.some(
          (field) => field.family === family && dirtyKeys.includes(field.key),
        ),
      );
    const nextErrors: Record<string, string> = {};
    const storedNow: Values = {};
    let savedCount = 0;
    let otherFailure = "";

    for (const family of families) {
      const familyFields = fields.filter((field) => field.family === family);
      const payload = Object.fromEntries(
        familyFields.map((field) => [field.key, norm(values[field.key])]),
      );
      if (family === "social" && supportsTelegramChannels) {
        if (dirtyKeys.includes("telegram")) {
          payload.telegram_channels_text = norm(values.telegram);
        }
        payload.telegram =
          saved.telegram?.split(/\r?\n/, 1)[0]?.split("|", 1)[0]?.trim() ?? "";
      }
      const parsed = familyContracts[family].safeParse(payload);
      if (!parsed.success) {
        for (const [key, messages] of Object.entries(
          parsed.error.flatten().fieldErrors,
        ))
          if ((messages as string[] | undefined)?.[0])
            nextErrors[key === "telegram_channels_text" ? "telegram" : key] =
              "القيمة أطول من المسموح.";
        continue;
      }
      try {
        const result = await updateContactFamily(family, parsed.data);
        Object.assign(
          storedNow,
          pickValues(result.data as Record<string, unknown>),
        );
        savedCount += familyFields.filter((field) =>
          dirtyKeys.includes(field.key),
        ).length;
      } catch (reason) {
        if (reason instanceof SettingsClientError && reason.fieldErrors)
          for (const [key, messages] of Object.entries(reason.fieldErrors))
            if (messages[0])
              nextErrors[key === "telegram_channels_text" ? "telegram" : key] =
                messages[0];
        if (!(reason instanceof SettingsClientError && reason.status === 422))
          otherFailure =
            reason instanceof Error ? reason.message : "تعذر الحفظ.";
      }
    }

    // Show the cleaned values the backend stored (e.g. +9665…, full links).
    setSaved((current) => ({ ...current, ...storedNow }));
    setValues((current) => ({ ...current, ...storedNow }));
    setServerErrors(nextErrors);
    setSaving(false);

    const errorKeys = Object.keys(nextErrors);
    if (errorKeys.length) {
      setFailure(
        `${savedCount ? `اتحفظ ${count(savedCount)} من التغييرات، و` : ""}${
          errorKeys.length === 1
            ? "حقل واحد رفضه الخادم"
            : `${count(errorKeys.length)} حقول رفضها الخادم`
        }. السبب مكتوب تحت كل حقل.`,
      );
      focusField(errorKeys[0]!);
    } else if (otherFailure) {
      setFailure(otherFailure);
    } else {
      setTouched(new Set());
      setNotice(
        savedCount === 1
          ? "تم حفظ التغيير، وظهر في الموقع."
          : `تم حفظ ${count(savedCount)} تغييرات، وظهرت في الموقع.`,
      );
    }
  }

  if (loading)
    return (
      <div className={styles.loading} aria-busy="true" aria-label="جار التحميل">
        {[1, 2, 3].map((item) => (
          <Skeleton key={item} className={styles.skeleton ?? ""} />
        ))}
      </div>
    );
  if (loadError)
    return (
      <ErrorState
        title="تعذر تحميل بيانات التواصل"
        description={loadError}
        retryLabel="إعادة المحاولة"
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );

  const familyStatus = (family: ContactFamily) => {
    const list = fields.filter((field) => field.family === family);
    return {
      total: list.length,
      filled: list.filter((field) => norm(values[field.key]) !== "").length,
      changed: list.filter((field) => dirtyKeys.includes(field.key)).length,
      errors: list.filter((field) => errorFor(field.key)).length,
    };
  };

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <span className={styles.kicker}>
            يظهر في فوتر الموقع وصفحات التواصل
          </span>
          <h2>بيانات التواصل والمنشأة</h2>
          <p>
            اكتب كل بيان بالطريقة المعتادة: الأرقام بأي صيغة، والحسابات باسم
            المستخدم أو الرابط. كل حقل يُراجَع أول ما تخرج منه، وتظهر تحته
            الصيغة اللي هيتحفظ بيها.
          </p>
        </div>
        <span
          className={`${styles.statePill} ${dirty ? styles.statePending : styles.stateSaved}`}
          role="status"
        >
          <i aria-hidden="true" />
          {dirty
            ? dirtyKeys.length === 1
              ? "تغيير واحد غير محفوظ"
              : `${count(dirtyKeys.length)} تغييرات غير محفوظة`
            : "كل البيانات محفوظة"}
        </span>
      </header>

      <nav className={styles.jump} aria-label="أقسام بيانات التواصل">
        {contactFamilies.map((family) => {
          const status = familyStatus(family.key);
          return (
            <a
              key={family.key}
              href={`#contact-${family.key}`}
              className={styles.jumpItem}
            >
              <span className={styles.jumpIcon} aria-hidden="true">
                <Glyph name={family.key} />
              </span>
              <span className={styles.jumpText}>
                <strong>{family.title}</strong>
                <small>
                  {displayDigits(`${status.filled} من ${status.total}`)} مُعبّأ
                </small>
              </span>
              {status.errors > 0 ? (
                <b className={styles.badgeError}>{count(status.errors)} خطأ</b>
              ) : status.changed > 0 ? (
                <b className={styles.badgeChanged}>
                  {count(status.changed)} تعديل
                </b>
              ) : null}
            </a>
          );
        })}
      </nav>

      {(failure || problems.length > 0) && (
        <div className={styles.summary} role="alert">
          <strong>{failure || "راجع الحقول دي قبل الحفظ:"}</strong>
          {problems.length > 0 && (
            <ul>
              {problems.map(({ field, message }) => (
                <li key={field.key}>
                  <button type="button" onClick={() => focusField(field.key)}>
                    {field.label}
                  </button>
                  <span>{message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {notice && (
        <p className={styles.notice} role="status">
          <span aria-hidden="true">✓</span>
          {notice}
        </p>
      )}

      {contactFamilies.map((family) => {
        const familyFields = fields.filter(
          (field) => field.family === family.key,
        );
        const status = familyStatus(family.key);
        return (
          <section
            key={family.key}
            id={`contact-${family.key}`}
            className={styles.section}
            aria-labelledby={`contact-${family.key}-title`}
          >
            <header className={styles.sectionHead}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <Glyph name={family.key} />
              </span>
              <div>
                <h3 id={`contact-${family.key}-title`}>{family.title}</h3>
                <p>{family.description}</p>
              </div>
              <span className={styles.meterWrap}>
                <small>
                  {displayDigits(`${status.filled}/${status.total}`)}
                </small>
                <span className={styles.meter} aria-hidden="true">
                  <i
                    style={{
                      inlineSize: `${(status.filled / Math.max(1, status.total)) * 100}%`,
                    }}
                  />
                </span>
              </span>
            </header>
            {family.key === "social" ? (
              <div className={styles.socialGrid}>
                {familyFields.map((field) => (
                  <SocialTile
                    key={field.key}
                    field={field}
                    value={values[field.key] ?? ""}
                    check={checks[field.key]!}
                    error={errorFor(field.key)}
                    changed={dirtyKeys.includes(field.key)}
                    onChange={change}
                    onLeave={leave}
                  />
                ))}
              </div>
            ) : (
              <div className={styles.rows}>
                {familyFields.map((field) => (
                  <FieldRow
                    key={field.key}
                    field={field}
                    value={values[field.key] ?? ""}
                    check={checks[field.key]!}
                    error={errorFor(field.key)}
                    changed={dirtyKeys.includes(field.key)}
                    onChange={change}
                    onLeave={leave}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}

      <footer
        className={`${styles.saveBar} ${dirty ? styles.saveBarActive : ""}`}
      >
        <div>
          <strong>
            {dirty
              ? dirtyKeys.length === 1
                ? "عندك تغيير واحد لم يُحفظ"
                : `عندك ${count(dirtyKeys.length)} تغييرات لم تُحفظ`
              : "لا توجد تغييرات"}
          </strong>
          <small>
            {dirty
              ? "الحفظ يراجع الحقول المعدّلة أولًا، ثم يرسلها."
              : "عدّل أي حقل وسيتفعّل زر الحفظ."}
          </small>
        </div>
        <div className={styles.saveActions}>
          <Button
            variant="secondary"
            disabled={!dirty || saving}
            onClick={discard}
          >
            تراجع عن التعديلات
          </Button>
          <Button
            loading={saving}
            disabled={!dirty}
            onClick={() => void save()}
          >
            حفظ التغييرات
          </Button>
        </div>
      </footer>
    </div>
  );
}

type FieldProps = {
  field: ContactField;
  value: string;
  check: FieldCheck;
  error: string | undefined;
  changed: boolean;
  onChange: (key: string, value: string) => void;
  onLeave: (key: string) => void;
};

function inputModeFor(field: ContactField) {
  return field.kind === "phone" || field.kind === "digits"
    ? "tel"
    : field.kind === "email"
      ? "email"
      : "url";
}

function Feedback({
  field,
  check,
  error,
  changed,
}: Pick<FieldProps, "field" | "check" | "error" | "changed">) {
  const id = `${inputId(field.key)}-feedback`;
  if (error)
    return (
      <p id={id} className={styles.error}>
        <span aria-hidden="true">!</span>
        {error}
      </p>
    );
  if (check.state !== "valid") return <span id={id} hidden />;
  // Phones always show what the number is; other fields only while edited.
  if (field.kind === "phone")
    return (
      <p id={id} className={changed ? styles.valid : styles.info}>
        <span aria-hidden="true">✓</span>
        {check.note ?? <bdi dir="ltr">{check.stored}</bdi>}
      </p>
    );
  if (!changed) return <span id={id} hidden />;
  return (
    <p id={id} className={styles.valid}>
      <span aria-hidden="true">✓</span>
      {check.note ? (
        check.note
      ) : field.kind === "multiline" ? (
        "العنوان سليم."
      ) : (
        <>
          هيتحفظ: <bdi dir="ltr">{check.stored}</bdi>
        </>
      )}
    </p>
  );
}

function ClearButton({
  field,
  onChange,
}: Pick<FieldProps, "field" | "onChange">) {
  return (
    <button
      type="button"
      className={styles.clear}
      aria-label={`مسح ${field.label}`}
      onClick={() => {
        onChange(field.key, "");
        document.getElementById(inputId(field.key))?.focus();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 7l10 10M17 7 7 17" />
      </svg>
    </button>
  );
}

function FieldRow({
  field,
  value,
  check,
  error,
  changed,
  onChange,
  onLeave,
}: FieldProps) {
  const id = inputId(field.key);
  const state = error
    ? styles.isError
    : changed && check.state === "valid"
      ? styles.isGood
      : "";
  const common = {
    id,
    value,
    placeholder: field.placeholder,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": `${id}-hint ${id}-feedback`,
    onBlur: () => onLeave(field.key),
  };
  return (
    <div className={`${styles.row} ${state}`}>
      <div className={styles.rowLabel}>
        <label htmlFor={id}>
          {field.label}
          {changed && (
            <span className={styles.changedDot} title="تعديل غير محفوظ" />
          )}
        </label>
        <p id={`${id}-hint`}>{field.hint}</p>
      </div>
      <div className={styles.rowControl}>
        <div
          className={`${styles.shell} ${field.kind === "multiline" ? styles.shellMulti : ""}`}
        >
          <span className={styles.shellIcon} aria-hidden="true">
            <Glyph name={field.key} />
          </span>
          {field.kind === "multiline" ? (
            <textarea
              {...common}
              rows={3}
              dir="rtl"
              onChange={(event) => onChange(field.key, event.target.value)}
            />
          ) : (
            <input
              {...common}
              type="text"
              dir="ltr"
              inputMode={inputModeFor(field)}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => onChange(field.key, event.target.value)}
            />
          )}
          {value && <ClearButton field={field} onChange={onChange} />}
        </div>
        <Feedback field={field} check={check} error={error} changed={changed} />
      </div>
    </div>
  );
}

function SocialTile({
  field,
  value,
  check,
  error,
  changed,
  onChange,
  onLeave,
}: FieldProps) {
  const id = inputId(field.key);
  const multiple = field.kind === "telegram";
  const link = !error && check.state === "valid" ? check.stored : "";
  return (
    <div
      className={`${styles.tile} ${error ? styles.isError : ""} ${link ? styles.tileOn : ""}`}
    >
      <label htmlFor={id} className={styles.tileHead}>
        <span
          className={styles.brand}
          style={{ background: field.color }}
          aria-hidden="true"
        >
          {field.mark}
        </span>
        <strong>{field.label}</strong>
        {changed && (
          <span className={styles.changedDot} title="تعديل غير محفوظ" />
        )}
        <small className={link ? styles.onLabel : styles.offLabel}>
          {link ? "ظاهر في الموقع" : "مخفي"}
        </small>
      </label>
      <div className={`${styles.shell} ${multiple ? styles.shellMulti : ""}`}>
        {multiple ? (
          <textarea
            id={id}
            value={value}
            rows={3}
            dir="ltr"
            spellCheck={false}
            placeholder={field.placeholder}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={`${id}-feedback`}
            onBlur={() => onLeave(field.key)}
            onChange={(event) => onChange(field.key, event.target.value)}
          />
        ) : (
          <input
            id={id}
            value={value}
            type="text"
            dir="ltr"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={field.placeholder}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={`${id}-feedback`}
            onBlur={() => onLeave(field.key)}
            onChange={(event) => onChange(field.key, event.target.value)}
          />
        )}
        {value && <ClearButton field={field} onChange={onChange} />}
      </div>
      {error ? (
        <p id={`${id}-feedback`} className={styles.error}>
          <span aria-hidden="true">!</span>
          {error}
        </p>
      ) : multiple ? (
        <p id={`${id}-feedback`} className={styles.muted}>
          اكتب كل رابط في سطر مستقل. أضف | ثم اسم القناة إذا أردت. ترتيب السطور
          هو ترتيب الأيقونات.
        </p>
      ) : link ? (
        <a
          id={`${id}-feedback`}
          className={styles.preview}
          href={link}
          target="_blank"
          rel="noreferrer noopener"
        >
          <bdi dir="ltr">{link.replace(/^https:\/\/(www\.)?/, "")}</bdi>
          <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <p id={`${id}-feedback`} className={styles.muted}>
          اتركه فارغًا لإخفاء الأيقونة من الموقع.
        </p>
      )}
    </div>
  );
}

const phonePath =
  "M6.6 3.5 9 6.2 7.6 8.7a12 12 0 0 0 7.7 7.7l2.5-1.4 2.7 2.4-1.6 3A3 3 0 0 1 16 21 14 14 0 0 1 3 8a3 3 0 0 1 1.6-2.9Z";
const glyphs: Record<string, string> = {
  business: "M4 21V8l8-5 8 5v13M9 21v-6h6v6M3 21h18",
  phones: phonePath,
  social:
    "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm0 0v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1",
  address:
    "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  map_url: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
  email: "M3 6h18v12H3zM3 7l9 6 9-6",
  commercial_register: "M5 3h10l4 4v14H5zM8 11h8M8 15h8M8 7h4",
  mail_url: "M3 8l9 6 9-6M3 8v10h18V8M3 8l9-5 9 5",
  support_phone:
    "M4 13a8 8 0 0 1 16 0v4a2 2 0 0 1-2 2h-1v-6h3M4 13v4a2 2 0 0 0 2 2h1v-6H4",
  management_phone: phonePath,
  backup_phone:
    "M4 20l1.3-4A8 8 0 1 1 8 18.8L4 20Zm5-11c0 3 3 6 6 6l1.2-1.6-2-1-1 .8a4 4 0 0 1-2.4-2.4l.8-1-1-2L9 9Z",
};

function Glyph({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" className={styles.glyph}>
      <path d={glyphs[name] ?? glyphs.business} />
    </svg>
  );
}
