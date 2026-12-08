import { describe, expect, it } from "vitest";

import {
  DEFAULT_DOCUMENT_TITLE_PREFIX,
  nextDefaultDocumentTitle,
  parseDefaultDocumentTitle,
} from "@/lib/services/default-title";

describe("default document titles", () => {
  it("starts at 1 when the owner has no generated titles", () => {
    expect(nextDefaultDocumentTitle([])).toBe(`${DEFAULT_DOCUMENT_TITLE_PREFIX} 1`);
  });

  it("advances sequentially through existing default titles", () => {
    expect(
      nextDefaultDocumentTitle([
        "Untitled document 1",
        "Untitled document 2",
        "Untitled document 3",
      ]),
    ).toBe("Untitled document 4");
  });

  it("uses the smallest free number after deletions or renames", () => {
    expect(
      nextDefaultDocumentTitle([
        "Untitled document 1",
        "Untitled document 3",
        "Untitled document 4",
      ]),
    ).toBe("Untitled document 2");
  });

  it("treats explicit titles as collisions", () => {
    expect(
      nextDefaultDocumentTitle([
        "Project notes",
        "Untitled document 1",
        "Untitled document 2",
      ]),
    ).toBe("Untitled document 3");
  });

  it("ignores non-default titles and unrelated numbers", () => {
    expect(
      nextDefaultDocumentTitle([
        "Untitled",
        "Untitled document",
        "Draft 1",
        "Untitled document 12px",
      ]),
    ).toBe("Untitled document 1");
  });

  it("matches default names case-insensitively without duplicating them", () => {
    expect(
      nextDefaultDocumentTitle([
        "untitled document 1",
        "Untitled Document 2",
      ]),
    ).toBe("Untitled document 3");
  });

  it("parses only positive integer suffixes", () => {
    expect(parseDefaultDocumentTitle("Untitled document 7")).toBe(7);
    expect(parseDefaultDocumentTitle("Untitled document 07")).toBe(7);
    expect(parseDefaultDocumentTitle("Untitled document 0")).toBeNull();
    expect(parseDefaultDocumentTitle("Untitled document -1")).toBeNull();
    expect(parseDefaultDocumentTitle("Untitled document 1.5")).toBeNull();
  });
});
