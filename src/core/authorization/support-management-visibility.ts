import type { AdminSummary } from "@/features/auth/domain/auth.contracts";

export type SupportManagementVisibility = {
  individual: boolean;
  institutional: boolean;
};

/** Navigation policy only; route and Backend authorization remain authoritative. */
export function resolveSupportManagementVisibility(
  actor: Pick<AdminSummary, "role"> & { isActive: boolean },
  _deployment: string | undefined,
  publicIntake: SupportManagementVisibility | undefined,
  capability?: { available: boolean; types: readonly string[] },
): SupportManagementVisibility | undefined {
  if (capability && actor.isActive) {
    return {
      individual:
        capability.available && capability.types.includes("individual"),
      institutional:
        capability.available && capability.types.includes("institutional"),
    };
  }
  // Compatibility while the Backend is upgraded: public intake is not an administrator's management switch.
  if (actor.role === "admin" && actor.isActive)
    return { individual: true, institutional: true };

  // Retain existing shared-CMS behavior, including unavailable settings.
  return publicIntake;
}
