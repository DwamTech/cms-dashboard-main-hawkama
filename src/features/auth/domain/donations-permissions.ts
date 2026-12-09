// Exact Donations subset of Laravel DashboardPermissionCatalog::keys().
// Recognition in auth metadata does not create a route or imply a view grant.
export const donationsPermissionLabels = {
  "donations.categories.view": "عرض تصنيفات التبرعات",
  "donations.categories.manage": "إدارة تصنيفات التبرعات",
  "donations.projects.view": "عرض مشاريع التبرعات",
  "donations.projects.manage": "إدارة مشاريع التبرعات",
  "donations.updates.view": "عرض تحديثات مشاريع التبرعات",
  "donations.updates.manage": "إدارة تحديثات مشاريع التبرعات",
  "donations.updates.publish": "نشر تحديثات مشاريع التبرعات",
  "donations.donors.view": "عرض المتبرعين",
  "donations.donors.manage": "إدارة المتبرعين",
  "donations.donations.view": "عرض سجلات التبرعات",
  "donations.reconciliation.view": "عرض حالات مطابقة التبرعات",
  "donations.reconciliation.decide": "قرارات مطابقة التبرعات (منح صريح)",
  "donations.reconciliation.execute": "تنفيذ تسوية تبرع مراجعة (منح صريح مستقل)",
} as const;

export const donationsAdditionalPermissions = [
  "donations.categories.view",
  "donations.categories.manage",
  "donations.projects.manage",
  "donations.updates.view",
  "donations.updates.manage",
  "donations.updates.publish",
  "donations.donors.view",
  "donations.donors.manage",
  "donations.donations.view",
  "donations.reconciliation.view",
  "donations.reconciliation.decide",
  "donations.reconciliation.execute",
] as const satisfies readonly (keyof typeof donationsPermissionLabels)[];
