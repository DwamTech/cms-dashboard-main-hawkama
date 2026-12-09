import { describe, expect, it } from "vitest";

import {
  createSupervisorSchema,
  editSupervisorSchema,
  normalizePermissions,
  normalizeSupervisorQuery,
  passwordChangeSchema,
  passwordMinLength,
  roleDescriptions,
  roleLabels,
  supervisorRoles,
} from "./supervisors.contracts";

describe("supervisors contracts", () => {
  it("matches the canonical roles and describes each one", () => {
    expect(supervisorRoles).toEqual(["admin", "editor", "author", "reviewer"]);
    for (const role of supervisorRoles) {
      expect(roleLabels[role]).toBeTruthy();
      expect(roleDescriptions[role]).toBeTruthy();
    }
  });

  it("rejects unknown roles, unknown permissions, duplicates and password mismatch", () => {
    const base = {
      name: "Supervisor",
      email: "supervisor@example.test",
      role: "editor",
      is_active: true,
      dashboard_permissions: ["books.manage"],
      password: "password123",
      password_confirmation: "password123",
    };
    expect(
      createSupervisorSchema.safeParse({ ...base, role: "manager" }).success,
    ).toBe(false);
    expect(
      createSupervisorSchema.safeParse({
        ...base,
        dashboard_permissions: ["unknown.manage"],
      }).success,
    ).toBe(false);
    expect(
      createSupervisorSchema.safeParse({
        ...base,
        dashboard_permissions: ["books.manage", "books.manage"],
      }).success,
    ).toBe(false);
    expect(
      createSupervisorSchema.safeParse({
        ...base,
        password_confirmation: "different",
      }).success,
    ).toBe(false);
  });

  it("edit keeps the stored permissions when only the role changes", () => {
    const current = {
      name: "Author",
      email: "author@example.test",
      role: "editor",
      is_active: true,
      dashboard_permissions: ["articles.manage"],
    };
    expect(
      editSupervisorSchema.parse({ ...current, role: "reviewer" })
        .dashboard_permissions,
    ).toEqual(["articles.manage"]);
  });

  it("normalizes duplicates and preserves future-module permissions", () => {
    expect(
      normalizePermissions(["books.manage", "books.manage", "visuals.manage"]),
    ).toEqual(["books.manage", "visuals.manage"]);
  });

  it("normalizes supported server-side query fields and fails closed", () => {
    expect(
      normalizeSupervisorQuery({
        search: "editor",
        role: "editor",
        is_active: "false",
        permission: "books.manage",
        page: "2",
      }),
    ).toEqual({
      search: "editor",
      role: "editor",
      is_active: "false",
      permission: "books.manage",
      page: 2,
    });
    expect(normalizeSupervisorQuery({ role: "root", page: "-1" })).toEqual({
      page: 1,
    });
  });

  it("explains a short or mismatching password in Arabic, for create and change alike", () => {
    const short = passwordChangeSchema.safeParse({
      password: "short",
      password_confirmation: "short",
    });
    expect(short.success).toBe(false);
    expect(JSON.stringify(short.error?.issues)).toContain(
      `ألا تقل عن ${passwordMinLength} أحرف`,
    );
    const mismatch = passwordChangeSchema.safeParse({
      password: "password123",
      password_confirmation: "password124",
    });
    expect(mismatch.success).toBe(false);
    expect(JSON.stringify(mismatch.error?.issues)).toContain("غير مطابق");
    expect(passwordMinLength).toBe(8);
    expect(
      passwordChangeSchema.safeParse({
        password: "password123",
        password_confirmation: "password123",
      }).success,
    ).toBe(true);
  });

  it("asks for a name and a valid email in Arabic", () => {
    const result = createSupervisorSchema.safeParse({
      name: " ",
      email: "not-an-email",
      role: "editor",
      is_active: true,
      dashboard_permissions: [],
      password: "password123",
      password_confirmation: "password123",
    });
    expect(result.success).toBe(false);
    const text = JSON.stringify(result.error?.issues);
    expect(text).toContain("اكتب اسم المشرف");
    expect(text).toContain("بريدًا إلكترونيًا صحيحًا");
  });
});
