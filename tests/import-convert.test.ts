import type { JSONContent } from "@tiptap/react";
import { describe, expect, it } from "vitest";

import {
  convertImportedFile,
  markdownToTiptap,
  plainTextToTiptap,
} from "@/lib/import/convert";

const ALLOWED_NODE_TYPES = new Set([
  "doc",
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "codeBlock",
  "horizontalRule",
  "text",
  "hardBreak",
]);

function blocks(doc: JSONContent): JSONContent[] {
  expect(doc.type).toBe("doc");
  return doc.content ?? [];
}

function allNodes(doc: JSONContent): JSONContent[] {
  const nodes: JSONContent[] = [];

  function walk(node: JSONContent) {
    nodes.push(node);
    node.content?.forEach(walk);
  }

  walk(doc);
  return nodes;
}

function textContent(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? []).map(textContent).join("");
}

function textNodes(doc: JSONContent): JSONContent[] {
  return allNodes(doc).filter((node) => node.type === "text");
}

function expectValidTiptap(doc: JSONContent) {
  expect(doc.type).toBe("doc");
  expect(Array.isArray(doc.content)).toBe(true);

  for (const node of allNodes(doc)) {
    expect(ALLOWED_NODE_TYPES.has(node.type ?? "")).toBe(true);
  }

  expect(JSON.stringify(doc)).not.toContain('"type":"html"');
}

describe("plain text conversion", () => {
  it("preserves multiple paragraphs and line breaks", () => {
    const doc = plainTextToTiptap(
      "Line one\nLine two\n\nSecond paragraph\n\n\nThird",
    );
    const content = blocks(doc);

    expect(content).toHaveLength(3);
    expect(content[0].content?.map((node) => node.type)).toEqual([
      "text",
      "hardBreak",
      "text",
    ]);
    expect(textContent(content[0])).toBe("Line oneLine two");
    expect(textContent(content[1])).toBe("Second paragraph");
    expect(textContent(content[2])).toBe("Third");
    expectValidTiptap(doc);
  });

  it("handles empty lines without creating empty nodes", () => {
    const doc = plainTextToTiptap("\n\nFirst\n\n\nSecond\n\n");
    const content = blocks(doc);

    expect(content).toHaveLength(2);
    expect(content.every((block) => (block.content?.length ?? 0) > 0)).toBe(
      true,
    );
  });

  it("strips a BOM and normalizes CRLF", () => {
    const doc = plainTextToTiptap("\uFEFFOne\r\n\r\nTwo");
    const content = blocks(doc);

    expect(content).toHaveLength(2);
    expect(textContent(content[0])).toBe("One");
    expect(textContent(content[1])).toBe("Two");
  });

  it("returns a valid empty document for empty input", () => {
    const doc = plainTextToTiptap("");

    expect(blocks(doc)).toHaveLength(1);
    expect(blocks(doc)[0].type).toBe("paragraph");
    expectValidTiptap(doc);
  });
});

describe("markdown block conversion", () => {
  it("converts headings and clamps deeper levels to three", () => {
    const doc = markdownToTiptap("# One\n## Two\n### Three\n#### Four");
    const headings = blocks(doc).filter((node) => node.type === "heading");

    expect(headings.map((heading) => heading.attrs?.level)).toEqual([
      1, 2, 3, 3,
    ]);
    expect(headings.map(textContent)).toEqual([
      "One",
      "Two",
      "Three",
      "Four",
    ]);
    expectValidTiptap(doc);
  });

  it("ignores empty headings", () => {
    const doc = markdownToTiptap("# \n## Real heading");
    const headings = blocks(doc).filter((node) => node.type === "heading");

    expect(headings).toHaveLength(1);
    expect(headings[0].attrs?.level).toBe(2);
  });

  it("converts bullet and numbered lists", () => {
    const doc = markdownToTiptap("- one\n- two\n\n1. first\n2. second");
    const content = blocks(doc);
    const bullet = content.find((node) => node.type === "bulletList");
    const ordered = content.find((node) => node.type === "orderedList");

    expect(bullet?.content).toHaveLength(2);
    expect(ordered?.content).toHaveLength(2);
    expect(bullet?.content?.map(textContent)).toEqual(["one", "two"]);
    expect(ordered?.content?.map(textContent)).toEqual(["first", "second"]);
    expectValidTiptap(doc);
  });

  it("converts blockquotes, fenced code, and horizontal rules", () => {
    const doc = markdownToTiptap(
      "> quoted line\n\n```js\nconst x = 1;\n```\n\n---",
    );
    const content = blocks(doc);
    const code = content.find((node) => node.type === "codeBlock");

    expect(content.some((node) => node.type === "blockquote")).toBe(true);
    expect(content.some((node) => node.type === "horizontalRule")).toBe(true);
    expect(code?.attrs?.language).toBe("js");
    expect(code ? textContent(code) : "").toBe("const x = 1;");
    expectValidTiptap(doc);
  });
});

describe("markdown inline conversion", () => {
  it("converts bold, italic, and inline code marks", () => {
    const doc = markdownToTiptap("Some **bold**, *italic*, and `code`.");
    const nodes = textNodes(doc);

    const bold = nodes.find((node) => node.text === "bold");
    const italic = nodes.find((node) => node.text === "italic");
    const code = nodes.find((node) => node.text === "code");

    expect(bold?.marks?.some((mark) => mark.type === "bold")).toBe(true);
    expect(italic?.marks?.some((mark) => mark.type === "italic")).toBe(true);
    expect(code?.marks?.some((mark) => mark.type === "code")).toBe(true);
    expectValidTiptap(doc);
  });

  it("keeps safe links and drops unsafe link targets", () => {
    const safe = markdownToTiptap("[Draftly](https://example.com)");
    const link = textNodes(safe).find((node) =>
      node.marks?.some((mark) => mark.type === "link"),
    );

    expect(link?.text).toBe("Draftly");
    expect(link?.marks?.[0]?.attrs?.href).toBe("https://example.com");

    const unsafe = markdownToTiptap("[click](javascript:alert(1))");
    const hasLink = textNodes(unsafe).some((node) =>
      node.marks?.some((mark) => mark.type === "link"),
    );

    expect(hasLink).toBe(false);
    expect(textNodes(unsafe).map((node) => node.text).join("")).toContain(
      "click",
    );
  });

  it("escapes markdown characters and keeps literal asterisks", () => {
    const doc = markdownToTiptap("\\*literal\\* and **unclosed");

    expect(textContent(blocks(doc)[0])).toBe("*literal* and **unclosed");
    expectValidTiptap(doc);
  });
});

describe("markdown safety and malformed input", () => {
  it("treats raw HTML as inert text", () => {
    const doc = markdownToTiptap(
      "<script>alert('x')</script>\n\n<img src=x onerror=alert(1)>",
    );
    const text = textNodes(doc)
      .map((node) => node.text ?? "")
      .join("\n");

    expect(text).toContain("<script>");
    expect(text).toContain("<img");
    expect(JSON.stringify(doc)).not.toContain('"type":"script"');
    expectValidTiptap(doc);
  });

  it("handles an unclosed code fence", () => {
    const doc = markdownToTiptap("```js\nconst x = 1;");

    expect(blocks(doc)[0].type).toBe("codeBlock");
    expect(textContent(blocks(doc)[0])).toBe("const x = 1;");
    expectValidTiptap(doc);
  });

  it("handles unsupported table-like syntax without crashing", () => {
    const doc = markdownToTiptap("| a | b |\n| - | - |");

    expect(blocks(doc)).toHaveLength(1);
    expect(blocks(doc)[0].type).toBe("paragraph");
    expectValidTiptap(doc);
  });
});

describe("file type dispatch", () => {
  it("uses markdown conversion for .md and .markdown, case-insensitively", () => {
    for (const name of ["notes.md", "notes.MARKDOWN"]) {
      const doc = convertImportedFile(name, "# Heading");
      expect(blocks(doc)[0].type).toBe("heading");
    }
  });

  it("uses plain text conversion for .txt", () => {
    const doc = convertImportedFile("notes.txt", "# Not a heading");

    expect(blocks(doc)[0].type).toBe("paragraph");
    expect(textContent(blocks(doc)[0])).toBe("# Not a heading");
  });
});
