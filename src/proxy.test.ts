import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";

describe("proxy", () => {
  it("redirects a guest from dashboard without calling a backend client", () => {
    const response = proxy(
      new NextRequest("https://cms.example.com/dashboard"),
    );

    expect(response.headers.get("location")).toBe(
      "https://cms.example.com/login?next=%2Fdashboard",
    );
  });

  it("keeps login available with a session cookie so expired sessions do not loop", () => {
    const response = proxy(
      new NextRequest("https://cms.example.com/login", {
        headers: { cookie: "cms_session=session-1" },
      }),
    );

    expect(response.headers.get("location")).toBeNull();
  });

  it("keeps login available when no session cookie is present", () => {
    const response = proxy(new NextRequest("https://cms.example.com/login"));

    expect(response.headers.get("location")).toBeNull();
  });
});


it("blocks protected media optimizer requests instead of caching draft previews", () => {
  for (const url of ["/api/publication-media/12345678-1234-4234-8234-123456789abc", "https://backend.example.test/api/publication-media/12345678-1234-4234-8234-123456789abc/file.jpg"]) {
    const request = new NextRequest("https://cms.example.test/_next/image?url=" + encodeURIComponent(url) + "&w=640&q=75");
    const response = proxy(request);
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  }
});
it("keeps the optimizer available for ordinary static images", () => {
  const response = proxy(new NextRequest("https://cms.example.test/_next/image?url=%2Flogo.png&w=640&q=75"));
  expect(response.headers.get("x-middleware-next")).toBe("1");
  expect(response.headers.get("location")).toBeNull();
});
