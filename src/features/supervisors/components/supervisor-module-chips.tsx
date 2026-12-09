import type { DashboardModuleStates } from "@/core/config/dashboard-module-keys";
import type { DashboardPermission } from "@/features/auth/domain/auth.contracts";
import { formatArabicNumber } from "@/shared/lib/arabic-format";

import { grantedModules, isModuleAvailable } from "../supervisor-modules";
import type { SupervisorRole } from "../supervisors.contracts";
import styles from "./supervisors.module.css";

/** A compact line saying what a supervisor can open: base pages + chosen modules. */
export function SupervisorModuleChips({
  role,
  permissions,
  states,
  max = 3,
}: {
  role: SupervisorRole;
  permissions: readonly DashboardPermission[];
  states: DashboardModuleStates;
  max?: number;
}) {
  if (role === "admin")
    return <span className={styles.fullAccessBadge}>وصول كامل</span>;
  const modules = grantedModules(permissions);
  if (modules.length === 0)
    return <span className={styles.baseOnly}>الصفحات الأساسية فقط</span>;
  const shown = modules.slice(0, max);
  return (
    <ul className={styles.moduleChips}>
      {shown.map((module) => {
        const available = isModuleAvailable(module, states);
        return (
          <li
            key={module.id}
            className={available ? undefined : styles.chipDormant}
            title={available ? undefined : "الوحدة متوقفة حاليًا"}
          >
            {module.label(states)}
          </li>
        );
      })}
      {modules.length > shown.length && (
        <li className={styles.chipMore}>
          +{formatArabicNumber(modules.length - shown.length)}
        </li>
      )}
    </ul>
  );
}
