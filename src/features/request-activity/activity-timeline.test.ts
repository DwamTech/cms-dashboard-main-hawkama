import { describe, expect, it } from "vitest";
import { relativeTime, timelineEvents } from "./activity-timeline";
import { withActivityBadges } from "./request-activity-navigation";
import type { RequestActivity } from "./request-activity.contracts";

const record = (id: number, created_at: string | null) => ({
  id,
  request_number: String(id).padStart(4, "0"),
  status: "pending" as const,
  created_at,
});

const data: RequestActivity = {
  categories: {
    individual: {
      total: 10,
      new: 2,
      recent: [record(1, "2026-11-10T10:00:00Z"), record(2, null)],
    },
    institutional: {
      total: 4,
      new: 3,
      recent: [record(3, "2026-11-11T10:00:00Z")],
    },
  },
  failed: [],
};

describe("activity timeline", () => {
  it("orders events newest first across categories, undated last", () => {
    const events = timelineEvents(data);
    expect(events.map((event) => `${event.category}-${event.id}`)).toEqual([
      "institutional-3",
      "individual-1",
      "individual-2",
    ]);
    expect(timelineEvents(undefined)).toEqual([]);
  });

  it("formats relative times and tolerates missing dates", () => {
    const now = Date.parse("2026-11-11T10:00:30Z");
    expect(relativeTime("2026-11-11T10:00:00Z", now)).toBe("الآن");
    expect(relativeTime(null, now)).toBe("دون تاريخ");
    expect(relativeTime("2026-11-11T07:00:00Z", now)).not.toBe("الآن");
  });
});

describe("sidebar counters", () => {
  it("shows the sum of child counts on the parent row", () => {
    const [parent] = withActivityBadges(
      [
        {
          id: "support",
          label: "إدارة طلبات الدعم",
          href: "/dashboard/support-requests",
          children: [
            {
              id: "individual",
              label: "دعم الأفراد",
              href: "/dashboard/support-requests/individual",
            },
            {
              id: "institutional",
              label: "دعم المؤسسات",
              href: "/dashboard/support-requests/institutional",
            },
          ],
        },
      ],
      data,
    );
    expect(parent?.notification?.count).toBe(5);
    expect(parent?.children?.map((child) => child.notification?.count)).toEqual(
      [2, 3],
    );
  });

  it("adds no parent badge when there is nothing new", () => {
    const [parent] = withActivityBadges(
      [
        {
          id: "support",
          label: "إدارة طلبات الدعم",
          href: "/dashboard/support-requests",
          children: [
            {
              id: "individual",
              label: "دعم الأفراد",
              href: "/dashboard/support-requests/individual",
            },
          ],
        },
      ],
      undefined,
    );
    expect(parent?.notification).toBeUndefined();
  });
});
