"use client";
import { useEffect, useRef, useState } from "react";
import { displayDigits } from "@/shared/lib/arabic-format";

import {
  normalizeContactPhone,
  resolveWhatsappPhone,
  supportWhatsappMessage,
  telHref,
  whatsappHref,
} from "../support-contact";
import styles from "./support-contact.module.css";

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
      />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3 .78.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.25-.12-1.47-.72-1.7-.8s-.39-.12-.56.12-.64.8-.79.97-.29.18-.54.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.33a.45.45 0 0 0-.02-.43c-.06-.12-.56-1.34-.76-1.84s-.4-.42-.56-.42h-.48a.92.92 0 0 0-.66.31 2.8 2.8 0 0 0-.87 2.07 4.86 4.86 0 0 0 1.02 2.58 11.1 11.1 0 0 0 4.25 3.76c1.58.68 2.2.74 2.99.62a2.55 2.55 0 0 0 1.68-1.18 2.07 2.07 0 0 0 .14-1.18c-.06-.1-.23-.17-.48-.29z"
      />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M16 1H6a2 2 0 0 0-2 2v12h2V3h10zm3 4H10a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16h-9V7h9z"
      />
    </svg>
  );
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // Fallback for non-secure contexts / denied permission.
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

/**
 * Call / WhatsApp / copy for one support request row. The number is normalised first
 * (see support-contact.ts); a value that cannot be proven dialable is shown as text only.
 */
export function SupportContactActions({
  phone,
  whatsappNumber,
  name,
  requestNumber,
  compact = false,
}: {
  phone: string | null;
  whatsappNumber?: string | null;
  name: string;
  requestNumber: string;
  /** Table rows: WhatsApp shows as an icon so the group fits one line. */
  compact?: boolean;
}) {
  const parsed = normalizeContactPhone(phone);
  const whatsapp = resolveWhatsappPhone(parsed, whatsappNumber);
  const [copied, setCopied] = useState<"" | "ok" | "failed">("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const foreign = parsed?.country && parsed.country.iso !== "BH";
  const kindLabel =
    parsed?.mobile === false
      ? "هاتف أرضي"
      : (parsed?.country?.name ?? "رقم دولي");

  return (
    <span
      className={`${styles.contact} ${compact ? styles.compact : ""}`}
      role="group"
      aria-label={`التواصل مع ${name}`}
    >
      {parsed ? (
        <a
          className={styles.call}
          href={telHref(parsed)}
          aria-label={`اتصال بـ${name} على الرقم ${parsed.display}`}
          title={`اتصال: ${parsed.display}`}
        >
          <PhoneIcon />
          <span dir="ltr" className={styles.number}>
            {parsed.display}
          </span>
          {(foreign || parsed.mobile === false || !parsed.country) && (
            <small className={styles.tag}>{kindLabel}</small>
          )}
        </a>
      ) : (
        <span
          className={styles.invalid}
          title="الرقم المسجّل غير مكتمل أو غير صالح للاتصال"
        >
          <span dir="ltr">{displayDigits(phone?.trim() || "لا يوجد رقم")}</span>
          {phone?.trim() ? <em>رقم غير صالح للاتصال</em> : null}
        </span>
      )}
      {whatsapp ? (
        <a
          className={styles.whatsapp}
          href={whatsappHref(
            whatsapp,
            supportWhatsappMessage(name, requestNumber),
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`مراسلة ${name} عبر واتساب على الرقم ${whatsapp.display} (تفتح في نافذة جديدة)`}
          title={
            whatsapp === parsed
              ? `واتساب: ${whatsapp.display}`
              : `واتساب (الرقم المخصص): ${whatsapp.display}`
          }
        >
          <ChatIcon />
          <span className={compact ? "sr-only" : undefined}>واتساب</span>
        </a>
      ) : (
        <span
          className={styles.whatsappOff}
          title="رقم أرضي ولا يوجد رقم واتساب صالح لهذا الطلب"
        >
          <ChatIcon />
          <span className="sr-only">واتساب غير متاح لهذا الرقم</span>
        </span>
      )}
      {parsed ? (
        <button
          type="button"
          className={styles.copy}
          aria-label={`نسخ الرقم ${parsed.display}`}
          title="نسخ الرقم"
          onClick={() => {
            void copyText(parsed.e164).then((ok) => {
              setCopied(ok ? "ok" : "failed");
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setCopied(""), 2200);
            });
          }}
        >
          <CopyIcon />
        </button>
      ) : null}
      <span className={styles.copied} aria-live="polite">
        {copied === "ok" ? "تم النسخ" : copied === "failed" ? "تعذر النسخ" : ""}
      </span>
    </span>
  );
}
