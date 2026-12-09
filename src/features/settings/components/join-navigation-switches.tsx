"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  joinApplicationTypes,
  joinApplicationTypeLabels,
  type JoinApplicationType,
} from "@/features/join-applications/join-applications.contracts";
import type { JoinNavigationVisibility } from "@/server/modules/join-navigation";
import styles from "./settings.module.css";

export function JoinNavigationSwitches({ visibility, disabled }: {
  visibility: JoinNavigationVisibility;
  disabled: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState<JoinApplicationType>();
  const [refreshing, refresh] = useTransition();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const inFlight = useRef(false);

  async function toggle(type: JoinApplicationType) {
    if (disabled || refreshing || inFlight.current) return;
    inFlight.current = true;
    setSaving(type);
    setNotice("");
    setError(false);
    try {
      const response = await fetch("/api/settings/join-navigation", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, visible: visibility[type] === false }),
      });
      if (!response.ok || (await response.json()).success !== true) throw new Error();
      refresh(() => router.refresh());
      setNotice("تم حفظ ظهور نوع الطلب.");
    } catch {
      setError(true);
    } finally {
      inFlight.current = false;
      setSaving(undefined);
    }
  }

  return (
    <div className={styles.joinSwitches}>
      <small>ظهور أنواع الطلبات في القائمة الجانبية ونظرة عامة على الطلبات.</small>
      {joinApplicationTypes.map((type) => {
        const visible = visibility[type] !== false;
        return (
          <div className={styles.joinSwitchRow} key={type}>
            <span>{joinApplicationTypeLabels[type]}</span>
            <button
              type="button"
              role="switch"
              aria-label={joinApplicationTypeLabels[type]}
              aria-checked={visible}
              disabled={disabled || Boolean(saving) || refreshing}
              className={visible ? styles.switchOn : styles.switchOff}
              onClick={() => void toggle(type)}
            >
              <span />
              {saving === type ? "جارٍ الحفظ…" : visible ? "ظاهرة" : "مخفية"}
            </button>
          </div>
        );
      })}
      {notice && <small role="status">{notice}</small>}
      {error && <small className={styles.errorNotice} role="alert">تعذّر حفظ ظهور الطلب. حاول مرة أخرى.</small>}
    </div>
  );
}
