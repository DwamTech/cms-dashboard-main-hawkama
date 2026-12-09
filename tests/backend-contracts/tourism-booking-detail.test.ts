import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");
const client = source(
  "src/features/tourism/application/tourism-operations.client.ts",
);

it("unwraps the Laravel detail resource before rendering visitor data", () => {
  const resource = source(
    "../DwamCMS/app/Modules/Tourism/Http/Resources/AdminTourBookingDetailResource.php",
  );
  expect(resource).toContain("'visitor'=>");
  expect(client).toContain(
    "request<{data:Booking&Record<string,unknown>}>(`/api/tourism/bookings/${id(value)}`)",
  );
  expect(client).toContain("return resource.data;");
});
