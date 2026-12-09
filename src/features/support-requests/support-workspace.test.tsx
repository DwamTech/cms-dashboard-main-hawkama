import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SupportRowActions } from "./components/support-row-actions";
import { workflowSteps } from "./components/support-request-workspace";
import { SupportPdfLink } from "./components/support-pdf-link";

const row = (status: "pending" | "archived") =>
  renderToStaticMarkup(
    <SupportRowActions
      softDelete
      kind="individual"
      id={7}
      requestNumber="0007"
      name="اسم اصطناعي"
      status={status}
      detailHref="/dashboard/support-requests/individual/7"
      onDone={() => {}}
    />,
  );

describe("table decisions", () => {
  it("shows قبول and رفض as visible buttons on open requests", () => {
    const html = row("pending");
    expect(html).toContain(">قبول<");
    expect(html).toContain(">رفض<");
    expect(html).toContain("التفاصيل");
  });
  it("offers no decision once a request is closed", () => {
    const html = row("archived");
    expect(html).not.toContain(">قبول<");
    expect(html).not.toContain(">رفض<");
  });
});

describe("request workflow stepper", () => {
  const states = (status: Parameters<typeof workflowSteps>[0]) =>
    workflowSteps(status).map((step) => step.state);
  it("marks the current step and everything before it", () => {
    expect(states("pending")).toEqual(["current", "upcoming", "upcoming", "upcoming"]);
    expect(states("documents_review")).toEqual(["done", "done", "current", "upcoming"]);
    expect(states("completed")).toEqual(["done", "done", "done", "done"]);
  });
  it("names the decision and flags rejection", () => {
    expect(workflowSteps("completed")[3]?.label).toBe("مقبول ومكتمل");
    expect(workflowSteps("rejected")[3]?.rejected).toBe(true);
  });
  it("leaves archived and deleted requests outside the path", () => {
    expect(new Set(states("archived"))).toEqual(new Set(["idle"]));
    expect(new Set(states("deleted"))).toEqual(new Set(["idle"]));
  });
});

it("the request page PDF button is prominent and keeps its label", () => {
  const html = renderToStaticMarkup(
    <SupportPdfLink kind="institutional" id="3" prominent />,
  );
  expect(html).toContain("PDF لهذا الطلب");
  expect(html).toContain("صفحة واحدة");
});
