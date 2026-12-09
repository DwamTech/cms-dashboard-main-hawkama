"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button, Dialog, IconButton } from "@/shared/components/ui";
import { deleteLibraryIndexSubmission } from "../application/library-indexes.client";
import type { LibraryIndexSubmission } from "../domain/library-indexes.contracts";
import styles from "./library-indexes.module.css";

export function LibraryIndexDeleteAction({
  item,
}: {
  item: LibraryIndexSubmission;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function closeDialog() {
    if (pending) return;
    setOpen(false);
    setError("");
  }

  async function confirmDelete() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await deleteLibraryIndexSubmission(item.type, item.id);
      setOpen(false);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حذف السجل.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <IconButton
        variant="danger"
        label={`حذف سجل ${item.name}`}
        title="حذف السجل"
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
        </svg>
      </IconButton>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) closeDialog();
        }}
        dismissible={!pending}
        title="حذف السجل"
        footer={
          <div className={styles.dialogActions}>
            <Button variant="secondary" disabled={pending} onClick={closeDialog}>
              تراجع
            </Button>
            <Button
              variant="danger"
              loading={pending}
              disabled={pending}
              onClick={() => void confirmDelete()}
            >
              تأكيد الحذف النهائي
            </Button>
          </div>
        }
      >
        <div className={styles.deleteDialog} dir="rtl">
          <span aria-hidden="true">!</span>
          <div>
            <p>سيتم حذف سجل «{item.name}» نهائيًا من قاعدة البيانات.</p>
            <strong>لا يمكن التراجع عن هذا الإجراء بعد تأكيده.</strong>
          </div>
        </div>
        {error && (
          <p className={styles.actionError} role="alert">
            {error}
          </p>
        )}
      </Dialog>
    </>
  );
}
