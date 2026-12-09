import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { dashboardPermissions } from "@/features/auth/domain/auth.contracts";
import { donationsPermissionLabels } from "@/features/auth/domain/donations-permissions";

const allGrants = Object.keys(donationsPermissionLabels);

it("matches the actual backend catalog exactly without wildcard or illustrative permissions", () => {
  const authority = readFileSync(
    resolve(
      process.cwd(),
      "../DwamCMS/app/Support/DashboardPermissionCatalog.php",
    ),
    "utf8",
  ).split("public static function requiresExplicitGrant")[0]!;
  const backendKeys = [...authority.matchAll(/'(donations\.[a-z_.]+)'/g)].map(
    (match) => match[1],
  );
  expect([...allGrants].sort()).toEqual(backendKeys.sort());
  expect(
    dashboardPermissions.filter((key) => key.startsWith("donations.")).sort(),
  ).toEqual([...allGrants].sort());
});
