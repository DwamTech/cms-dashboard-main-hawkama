"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import type { DashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import type { DashboardModuleStates } from "@/core/config/dashboard-module-keys";
import type { DashboardPermission } from "@/features/auth/domain/auth.contracts";
import { ErrorState } from "@/shared/components/ui/feedback";
import { FormField, PasswordInput, Select } from "@/shared/components/ui/forms";
import { Button, Input, Skeleton } from "@/shared/components/ui/primitives";
import { formatArabicNumber } from "@/shared/lib/arabic-format";

import {
  createSupervisorSchema,
  editSupervisorSchema,
  normalizePermissions,
  passwordMinLength,
  roleDescriptions,
  roleLabels,
  supervisorRoles,
  type SupervisorRole,
} from "../supervisors.contracts";
import {
  createSupervisor,
  getSupervisor,
  SupervisorsClientError,
  updateSupervisor,
} from "../supervisors.client";
import {
  basePages,
  dormantModules,
  previewNavigationLabels,
  withBaseAccess,
  type SupervisorModule,
} from "../supervisor-modules";
import { useBinqasimSupportReports } from "@/features/website/deployment-context";
import { useSupportModules } from "@/features/settings/use-support-modules";
import { contentPermissionEnabled } from "@/features/settings/module-availability";
import { SupervisorModulePicker } from "./supervisor-module-picker";
import styles from "./supervisors.module.css";

type Values = {
  name: string;
  email: string;
  role: SupervisorRole;
  is_active: boolean;
  dashboard_permissions: DashboardPermission[];
  password: string;
  password_confirmation: string;
};

const initialValues: Values = {
  name: "",
  email: "",
  role: "editor",
  is_active: true,
  dashboard_permissions: [],
  password: "",
  password_confirmation: "",
};

export function SupervisorForm({
  mode,
  supervisorId,
  moduleStates,
  moduleFlags,
  runtimeManaged = false,
}: {
  mode: "create" | "edit";
  supervisorId?: string;
  /** Developer switches, read on the server for this page load. */
  moduleStates: DashboardModuleStates;
  moduleFlags: DashboardModuleFlags;
  runtimeManaged?: boolean;
}) {
  const router = useRouter();
  const isBinqasim = useBinqasimSupportReports();
  const binqasim = isBinqasim && !runtimeManaged;
  const supportModules = useSupportModules(binqasim);
  // Bin Qasim also ties a grant to the site's public switch for that module.
  const offered = useCallback(
    (module: SupervisorModule) =>
      !binqasim ||
      contentPermissionEnabled(
        module.primary,
        moduleFlags,
        supportModules.settings,
      ),
    [binqasim, moduleFlags, supportModules.settings],
  );
  const [values, setValues] = useState<Values>(initialValues);
  const [loading, setLoading] = useState(mode === "edit");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode !== "edit" || !supervisorId) return;
    const controller = new AbortController();
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const supervisor = await getSupervisor(
          supervisorId ?? "",
          controller.signal,
        );
        if (!active) return;
        setValues({
          name: supervisor.name,
          email: supervisor.email,
          role: supervisor.role,
          is_active: supervisor.is_active,
          dashboard_permissions: supervisor.dashboard_permissions,
          password: "",
          password_confirmation: "",
        });
      } catch (reason) {
        if (active)
          setLoadError(
            reason instanceof Error ? reason.message : "تعذر تحميل المشرف.",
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
  }, [mode, reloadKey, supervisorId]);

  const permissions = useMemo(
    () => withBaseAccess(normalizePermissions(values.dashboard_permissions)),
    [values.dashboard_permissions],
  );
  const dormant = useMemo(
    () => dormantModules(permissions, moduleStates),
    [permissions, moduleStates],
  );
  const sidebarPages = useMemo(
    () =>
      previewNavigationLabels(
        values.role,
        permissions,
        moduleFlags,
        moduleStates,
      ),
    [values.role, permissions, moduleFlags, moduleStates],
  );
  const isAdminRole = values.role === "admin";
  const passwordMismatch =
    values.password_confirmation.length > 0 &&
    values.password !== values.password_confirmation;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    setFieldErrors({});
    try {
      let result;
      if (mode === "create") {
        const parsed = createSupervisorSchema.safeParse({
          ...values,
          dashboard_permissions: permissions,
        });
        if (!parsed.success) {
          setFieldErrors(parsed.error.flatten().fieldErrors);
          setError("راجع الحقول الموضحة قبل الحفظ.");
          return;
        }
        result = await createSupervisor(parsed.data);
      } else {
        const parsed = editSupervisorSchema.safeParse({
          name: values.name,
          email: values.email,
          role: values.role,
          is_active: values.is_active,
          dashboard_permissions: permissions,
        });
        if (!parsed.success) {
          setFieldErrors(parsed.error.flatten().fieldErrors);
          setError("راجع الحقول الموضحة قبل الحفظ.");
          return;
        }
        result = await updateSupervisor(supervisorId ?? "", parsed.data);
      }
      router.push(`/dashboard/supervisors/${result.user.id}?saved=1`);
      router.refresh();
    } catch (reason) {
      if (reason instanceof SupervisorsClientError)
        setFieldErrors(reason.fieldErrors ?? {});
      setError(reason instanceof Error ? reason.message : "تعذر الحفظ.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <Skeleton className={styles.formSkeleton ?? ""} aria-label="تحميل" />
    );
  if (loadError)
    return (
      <ErrorState
        title="تعذر تحميل بيانات المشرف"
        description={loadError}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  return (
    <form className={styles.formLayout} onSubmit={submit} noValidate>
      {error && (
        <p className={styles.errorNotice} role="alert">
          {error}
        </p>
      )}

      <section className={styles.formCard} aria-labelledby="supervisor-account">
        <header>
          <span className={styles.cardIcon} aria-hidden="true">
            1
          </span>
          <div>
            <h2 id="supervisor-account">بيانات الحساب</h2>
            <p>الاسم والبريد وكلمة المرور التي سيدخل بها المشرف.</p>
          </div>
        </header>
        <div className={styles.formGrid}>
          <FormField
            label="الاسم"
            error={Boolean(fieldErrors.name?.[0])}
            message={fieldErrors.name?.[0]}
          >
            <Input
              value={values.name}
              autoComplete="name"
              onChange={(event) => set("name", event.target.value)}
            />
          </FormField>
          <FormField
            label="البريد الإلكتروني"
            error={Boolean(fieldErrors.email?.[0])}
            message={fieldErrors.email?.[0]}
          >
            <Input
              type="email"
              dir="ltr"
              value={values.email}
              autoComplete="email"
              onChange={(event) => set("email", event.target.value)}
            />
          </FormField>
          {mode === "create" && (
            <>
              <FormField
                label="كلمة المرور"
                description={`${formatArabicNumber(passwordMinLength)} أحرف على الأقل.`}
                error={Boolean(fieldErrors.password?.[0])}
                message={fieldErrors.password?.[0]}
              >
                <PasswordInput
                  value={values.password}
                  autoComplete="new-password"
                  onChange={(event) => set("password", event.target.value)}
                />
              </FormField>
              <FormField
                label="تأكيد كلمة المرور"
                error={
                  Boolean(fieldErrors.password_confirmation?.[0]) ||
                  passwordMismatch
                }
                message={
                  fieldErrors.password_confirmation?.[0] ??
                  (passwordMismatch
                    ? "تأكيد كلمة المرور غير مطابق."
                    : undefined)
                }
              >
                <PasswordInput
                  value={values.password_confirmation}
                  autoComplete="new-password"
                  onChange={(event) =>
                    set("password_confirmation", event.target.value)
                  }
                />
              </FormField>
            </>
          )}
          <FormField label="الدور" description={roleDescriptions[values.role]}>
            <Select
              value={values.role}
              options={supervisorRoles.map((role) => ({
                value: role,
                label: roleLabels[role],
              }))}
              onValueChange={(value) => set("role", value as SupervisorRole)}
            />
          </FormField>
          <label className={styles.activeField}>
            <input
              type="checkbox"
              checked={values.is_active}
              onChange={(event) => set("is_active", event.target.checked)}
            />
            <span>
              <strong>الحساب نشط</strong>
              <small>الحساب المعطل لا يستطيع دخول لوحة التحكم.</small>
            </span>
          </label>
        </div>
      </section>

      <section className={styles.formCard} aria-labelledby="supervisor-access">
        <header>
          <span className={styles.cardIcon} aria-hidden="true">
            2
          </span>
          <div>
            <h2 id="supervisor-access">الصفحات والوحدات</h2>
            <p>
              يرى المشرف الصفحات الأساسية دائمًا، ثم الوحدات التي تختارها له من
              الوحدات المفعّلة فقط.
            </p>
          </div>
        </header>

        <div className={styles.basePages}>
          <span>صفحات أساسية لكل الحسابات</span>
          <ul>
            {basePages.map((page) => (
              <li key={page.href}>{page.label}</li>
            ))}
          </ul>
        </div>

        {fieldErrors.dashboard_permissions?.[0] && (
          <p className={styles.errorNotice} role="alert">
            {fieldErrors.dashboard_permissions[0]}
          </p>
        )}

        {isAdminRole ? (
          <p className={styles.adminNotice}>
            مدير النظام يصل إلى كل الوحدات المفعّلة تلقائيًا، فلا حاجة لاختيار
            وحدات له.
          </p>
        ) : (
          <>
            {binqasim && supportModules.error && (
              <ErrorState
                title="تعذر التحقق من الوحدات المفعلة"
                onRetry={() => void supportModules.refresh()}
              />
            )}
            <SupervisorModulePicker
              states={moduleStates}
              value={values.dashboard_permissions}
              disabled={
                binqasim &&
                (supportModules.loading ||
                  supportModules.saving ||
                  !supportModules.settings)
              }
              offered={offered}
              onChange={(next) => set("dashboard_permissions", next)}
            />
            {dormant.length > 0 && (
              <p className={styles.dormantNotice} role="note">
                لهذا الحساب صلاحيات لوحدات متوقفة حاليًا (
                {dormant.map((module) => module.label(moduleStates)).join("، ")}
                ). لا تظهر له صفحاتها، وتبقى محفوظة وتعمل عند إعادة تفعيل
                الوحدة.
              </p>
            )}
          </>
        )}
      </section>

      <aside className={styles.accessSummary} aria-label="ملخص الوصول">
        <div>
          <span>ما سيراه المشرف في القائمة الجانبية</span>
          <h2>{values.name.trim() || "مشرف جديد"}</h2>
          <p>
            {isAdminRole
              ? "كل الصفحات المفعّلة."
              : `${formatArabicNumber(sidebarPages.length)} في القائمة الجانبية، إضافةً إلى «حسابي».`}
          </p>
        </div>
        {!isAdminRole && (
          <ul>
            {sidebarPages.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        )}
      </aside>

      <footer className={styles.formActions}>
        <Link href="/dashboard/supervisors">إلغاء</Link>
        <Button type="submit" loading={submitting}>
          {mode === "create" ? "إنشاء المشرف" : "حفظ التغييرات"}
        </Button>
      </footer>
    </form>
  );
}
