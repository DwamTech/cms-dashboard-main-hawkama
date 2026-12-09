"use client";

import { useState } from "react";

import { Button } from "@/shared/components/ui";

import { setArticlePinned } from "../articles.client";
import type { Article } from "../articles.contracts";
import styles from "./articles.module.css";

export function ArticlePinControl({
  article,
  canPin,
}: {
  article: Pick<Article, "id" | "title" | "content_type" | "is_pinned">;
  canPin: boolean;
}) {
  const [saved, setSaved] = useState<boolean>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  if (article.content_type !== "news" || article.is_pinned === undefined) return null;

  const pinned = saved ?? article.is_pinned;
  if (!canPin && !pinned) return null;

  async function changePin() {
    setPending(true);
    setError(undefined);
    try {
      const result = await setArticlePinned(article.id, !pinned);
      setSaved(result.is_pinned);
    } catch {
      setError("تعذر تحديث تثبيت الخبر. حاول مرة أخرى.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.pinControl}>
      {canPin && (
        <Button
          type="button"
          className={styles.pinButton ?? ""}
          variant="secondary"
          aria-label={`تثبيت الخبر: ${article.title}`}
          aria-pressed={pinned}
          disabled={pending}
          onClick={() => void changePin()}
        >
          {pending ? "جارٍ الحفظ…" : pinned ? "إلغاء التثبيت" : "تثبيت الخبر"}
        </Button>
      )}
      <span aria-live="polite">
        {pinned ? <span className={styles.pinBadge}>مثبّت</span> : saved === false ? "أُلغي التثبيت" : null}
      </span>
      {error && <small role="alert" className={styles.pinError}>{error}</small>}
    </div>
  );
}
