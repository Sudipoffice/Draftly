import type { JSONContent } from "@tiptap/react";

import { isMarkdownFileName } from "@/lib/import/constants";

function textNode(text: string, marks?: JSONContent["marks"]): JSONContent {
  if (marks && marks.length > 0) {
    return { type: "text", text, marks };
  }
  return { type: "text", text };
}

function safeHref(href: string): string | null {
  const trimmed = href.trim();
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;
  return null;
}

interface InlinePattern {
  regex: RegExp;
  build: (match: RegExpMatchArray) => JSONContent[];
}

const INLINE_PATTERNS: InlinePattern[] = [
  {
    regex: /^`([^`\n]+)`/,
    build: (match) => [textNode(match[1], [{ type: "code" }])],
  },
  {
    regex: /^!\[([^\]]*)\]\([^)\s]*\)/,
    build: (match) => (match[1] ? [textNode(match[1])] : []),
  },
  {
    regex: /^\[([^\]]+)\]\(([^)\s]+)\)/,
    build: (match) => {
      const href = safeHref(match[2]);
      return [
        href
          ? textNode(match[1], [{ type: "link", attrs: { href } }])
          : textNode(match[1]),
      ];
    },
  },
  {
    regex: /^\*\*([^*]+)\*\*/,
    build: (match) => [textNode(match[1], [{ type: "bold" }])],
  },
  {
    regex: /^__([^_]+)__/,
    build: (match) => [textNode(match[1], [{ type: "bold" }])],
  },
  {
    regex: /^~~([^~]+)~~/,
    build: (match) => [textNode(match[1], [{ type: "strike" }])],
  },
  {
    regex: /^\*([^*]+)\*/,
    build: (match) => [textNode(match[1], [{ type: "italic" }])],
  },
  {
    regex: /^_([^_]+)_/,
    build: (match) => [textNode(match[1], [{ type: "italic" }])],
  },
];

function parseInline(text: string): JSONContent[] {
  const nodes: JSONContent[] = [];
  let rest = text;

  while (rest.length > 0) {
    if (
      rest.startsWith("\\") &&
      rest.length > 1 &&
      /[\\`*_{}[\]()#+\-.!~>|]/.test(rest[1])
    ) {
      nodes.push(textNode(rest[1]));
      rest = rest.slice(2);
      continue;
    }

    let matched = false;

    for (const pattern of INLINE_PATTERNS) {
      const match = rest.match(pattern.regex);
      if (match) {
        nodes.push(...pattern.build(match));
        rest = rest.slice(match[0].length);
        matched = true;
        break;
      }
    }

    if (matched) continue;

    const nextSpecial = rest.slice(1).search(/[\\`*_~[!]/);
    const take = nextSpecial === -1 ? rest.length : nextSpecial + 1;
    nodes.push(textNode(rest.slice(0, take)));
    rest = rest.slice(take);
  }

  return nodes;
}

const FENCE_OPEN = /^\s*```\s*([\w-]*)\s*$/;
const FENCE_CLOSE = /^\s*```\s*$/;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const HORIZONTAL_RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const BLOCKQUOTE = /^\s*>\s?/;
const UNORDERED_ITEM = /^\s*[-*+]\s+/;
const ORDERED_ITEM = /^\s*\d+[.)]\s+/;

function isBlockStart(line: string): boolean {
  return (
    FENCE_OPEN.test(line) ||
    HEADING.test(line) ||
    HORIZONTAL_RULE.test(line) ||
    BLOCKQUOTE.test(line) ||
    UNORDERED_ITEM.test(line) ||
    ORDERED_ITEM.test(line)
  );
}

function paragraphFromLines(lines: string[]): JSONContent {
  const content: JSONContent[] = [];

  lines.forEach((line, index) => {
    if (index > 0) {
      content.push({ type: "hardBreak" });
    }
    content.push(...parseInline(line));
  });

  return content.length > 0
    ? { type: "paragraph", content }
    : { type: "paragraph" };
}

function listItemFromText(text: string): JSONContent {
  const inline = parseInline(text);
  return {
    type: "listItem",
    content: [
      inline.length > 0
        ? { type: "paragraph", content: inline }
        : { type: "paragraph" },
    ],
  };
}

function convertBlocks(lines: string[]): JSONContent[] {
  const blocks: JSONContent[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(FENCE_OPEN);

    if (fence) {
      const language = fence[1];
      const code: string[] = [];
      index += 1;

      while (index < lines.length && !FENCE_CLOSE.test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }

      if (index < lines.length) {
        index += 1;
      }

      blocks.push({
        type: "codeBlock",
        ...(language ? { attrs: { language } } : {}),
        ...(code.length > 0 ? { content: [textNode(code.join("\n"))] } : {}),
      });
      continue;
    }

    const heading = line.match(HEADING);

    if (heading) {
      const level = Math.min(heading[1].length, 3);
      const inline = parseInline(heading[2]);
      index += 1;

      if (inline.length === 0) {
        continue;
      }

      blocks.push({
        type: "heading",
        attrs: { level },
        content: inline,
      });
      continue;
    }

    if (HORIZONTAL_RULE.test(line)) {
      blocks.push({ type: "horizontalRule" });
      index += 1;
      continue;
    }

    if (BLOCKQUOTE.test(line)) {
      const inner: string[] = [];

      while (index < lines.length && BLOCKQUOTE.test(lines[index])) {
        inner.push(lines[index].replace(BLOCKQUOTE, ""));
        index += 1;
      }

      const content = convertBlocks(inner);
      blocks.push({
        type: "blockquote",
        ...(content.length > 0 ? { content } : {}),
      });
      continue;
    }

    if (UNORDERED_ITEM.test(line)) {
      const items: JSONContent[] = [];

      while (index < lines.length && UNORDERED_ITEM.test(lines[index])) {
        items.push(listItemFromText(lines[index].replace(UNORDERED_ITEM, "")));
        index += 1;
      }

      blocks.push({ type: "bulletList", content: items });
      continue;
    }

    if (ORDERED_ITEM.test(line)) {
      const items: JSONContent[] = [];

      while (index < lines.length && ORDERED_ITEM.test(lines[index])) {
        items.push(listItemFromText(lines[index].replace(ORDERED_ITEM, "")));
        index += 1;
      }

      blocks.push({ type: "orderedList", content: items });
      continue;
    }

    const paragraphLines: string[] = [];

    while (
      index < lines.length &&
      lines[index].trim() &&
      !isBlockStart(lines[index])
    ) {
      paragraphLines.push(lines[index].trim());
      index += 1;
    }

    blocks.push(paragraphFromLines(paragraphLines));
  }

  return blocks;
}

export function markdownToTiptap(content: string): JSONContent {
  const normalized = content
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n");
  const blocks = convertBlocks(normalized.split("\n"));

  return {
    type: "doc",
    content: blocks.length > 0 ? blocks : [{ type: "paragraph" }],
  };
}

export function plainTextToTiptap(content: string): JSONContent {
  const normalized = content
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n");
  const blocks: JSONContent[] = [];
  let paragraphLines: string[] = [];

  function flushParagraph() {
    const inline: JSONContent[] = [];

    paragraphLines.forEach((line, index) => {
      if (index > 0) {
        inline.push({ type: "hardBreak" });
      }
      inline.push(textNode(line));
    });

    if (inline.length > 0) {
      blocks.push({ type: "paragraph", content: inline });
    }

    paragraphLines = [];
  }

  for (const line of normalized.split("\n")) {
    if (line.trim()) {
      paragraphLines.push(line);
    } else {
      flushParagraph();
    }
  }

  flushParagraph();

  return {
    type: "doc",
    content: blocks.length > 0 ? blocks : [{ type: "paragraph" }],
  };
}

export function convertImportedFile(
  fileName: string,
  content: string,
): JSONContent {
  return isMarkdownFileName(fileName)
    ? markdownToTiptap(content)
    : plainTextToTiptap(content);
}
