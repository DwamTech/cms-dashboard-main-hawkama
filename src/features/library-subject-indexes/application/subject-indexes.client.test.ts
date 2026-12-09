import { describe, expect, it } from "vitest";

import {
  SubjectIndexesClientError,
  subjectIndexesErrorMessage,
} from "./subject-indexes.client";

describe("subject indexes client errors", () => {
  it("provides a clear Arabic message for a parent delete conflict", () => {
    expect(subjectIndexesErrorMessage(409)).toContain("يحتوي على عناصر");
    expect(
      new SubjectIndexesClientError(
        409,
        "Subject index is currently used by items.",
      ).message,
    ).toBe(subjectIndexesErrorMessage(409));
  });
});
