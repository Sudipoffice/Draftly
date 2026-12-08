import { describe, expect, it } from "vitest";

import {
  isMarkdownFileName,
  isSupportedImportFileName,
  MAX_IMPORT_BYTES,
  titleFromFileName,
} from "@/lib/import/constants";
import {
  isProbablyBinary,
  validateImportContent,
} from "@/lib/import/validate";

describe("import file name helpers", () => {
  it("accepts txt and markdown extensions case-insensitively", () => {
    for (const name of ["a.txt", "a.TXT", "a.md", "a.Md", "a.markdown"]) {
      expect(isSupportedImportFileName(name)).toBe(true);
    }
  });

  it("rejects unsupported extensions", () => {
    for (const name of ["a.pdf", "a.docx", "a.png", "a", "a.md.exe"]) {
      expect(isSupportedImportFileName(name)).toBe(false);
    }
  });

  it("only treats .md/.markdown as markdown", () => {
    expect(isMarkdownFileName("a.md")).toBe(true);
    expect(isMarkdownFileName("a.markdown")).toBe(true);
    expect(isMarkdownFileName("a.txt")).toBe(false);
    expect(isMarkdownFileName("a.pdf")).toBe(false);
  });

  it("derives a title without the final extension", () => {
    expect(titleFromFileName("notes.txt")).toBe("notes");
    expect(titleFromFileName("quarterly-plan.md")).toBe("quarterly-plan");
    expect(titleFromFileName("archive.tar.md")).toBe("archive.tar");
    expect(titleFromFileName(".md")).toBe("Imported document");
  });
});

describe("binary detection", () => {
  it("accepts readable text with normal whitespace", () => {
    expect(isProbablyBinary("Hello\n\tworld\r\n")).toBe(false);
    expect(isProbablyBinary("Unicode: café — 你好")).toBe(false);
  });

  it("rejects NUL bytes", () => {
    expect(isProbablyBinary("hello\u0000world")).toBe(true);
  });

  it("rejects a high concentration of control characters", () => {
    expect(isProbablyBinary("\u0001\u0002\u0003\u0004\u0005\u0006")).toBe(true);
  });
});

describe("server-side import content validation", () => {
  it("accepts a valid txt file", () => {
    expect(validateImportContent("notes.txt", "Hello world")).toBeNull();
  });

  it("accepts a valid markdown file", () => {
    expect(validateImportContent("notes.md", "# Hello")).toBeNull();
  });

  it("rejects unsupported extensions", () => {
    const problem = validateImportContent("notes.pdf", "Hello");

    expect(problem?.status).toBe(400);
    expect(problem?.message).toMatch(/\.txt/);
  });

  it("rejects empty and whitespace-only files", () => {
    expect(validateImportContent("notes.txt", "")?.message).toBe(
      "The file is empty",
    );
    expect(validateImportContent("notes.txt", "  \n\t ")?.message).toBe(
      "The file is empty",
    );
  });

  it("rejects content over 2 MB by byte length", () => {
    const problem = validateImportContent(
      "big.txt",
      "a".repeat(MAX_IMPORT_BYTES + 1),
    );

    expect(problem?.status).toBe(413);
    expect(problem?.message).toContain("2 MB");
  });

  it("measures UTF-8 bytes rather than string length", () => {
    const emoji = "😀".repeat(600_000);

    expect(emoji.length).toBeLessThan(MAX_IMPORT_BYTES);
    expect(validateImportContent("big.txt", emoji)?.status).toBe(413);
  });

  it("rejects binary content", () => {
    const problem = validateImportContent("notes.txt", "hello\u0000world");

    expect(problem?.status).toBe(400);
    expect(problem?.message).toMatch(/readable text/i);
  });
});
