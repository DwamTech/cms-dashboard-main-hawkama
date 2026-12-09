"use client";
import type { NavigationItem } from "@/shared/components/layout/admin-shell";
import {
  requestCategories,
  categoryListHref,
  type RequestCategory,
} from "./request-activity.contracts";
import type { RequestActivity } from "./request-activity.contracts";
export function activityNavigationCategories(
  navigation: readonly NavigationItem[],
): RequestCategory[] {
  const hrefs = navigation
    .filter((item) => !item.disabled && !item.external)
    .flatMap((item) => [
      item.href,
      ...(item.children
        ?.filter((child) => !child.disabled && !child.external)
        .map((child) => child.href) ?? []),
    ]);
  return requestCategories.filter(
    (category) =>
      hrefs.includes(categoryListHref(category)) ||
      ((category === "complaint" || category === "suggestion") &&
        hrefs.includes("/dashboard/feedback")),
  );
}
export function withActivityBadges(
  navigation: NavigationItem[],
  data?: RequestActivity,
): NavigationItem[] {
  return navigation.map((item) => {
    const category = requestCategories.find(
      (category) => item.href === categoryListHref(category),
    );
    // Bin Qasim has a single feedback destination: expose its two existing type filters as children.
    const children =
      item.href === "/dashboard/feedback" && !item.children
        ? [
            {
              id: "feedback-complaint",
              label: "الشكاوى",
              href: categoryListHref("complaint"),
            },
            {
              id: "feedback-suggestion",
              label: "المقترحات",
              href: categoryListHref("suggestion"),
            },
          ]
        : item.children;
    const badgedChildren = children
      ? withActivityBadges(children, data)
      : undefined;
    // Parent rows show the total of their children so counts are visible while collapsed.
    const childTotal = badgedChildren?.reduce(
      (sum, child) => sum + (child.notification?.count ?? 0),
      0,
    );
    return {
      ...item,
      ...(!category && childTotal
        ? { notification: { count: childTotal, label: "طلبات جديدة" } }
        : {}),
      ...(category && data?.categories[category]
        ? {
            notification: {
              count: data.categories[category].new,
              label: "طلبات جديدة",
            },
          }
        : {}),
      ...(badgedChildren ? { children: badgedChildren } : {}),
    };
  });
}
