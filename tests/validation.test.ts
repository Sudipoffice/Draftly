import { describe, expect, it } from "vitest";

import { MAX_IMPORT_BYTES } from "@/lib/import/constants";
import {
  createDocumentSchema,
  documentIdSchema,
  grantShareSchema,
  importDocumentSchema,
  loginSchema,
  shareRoleSchema,
  tiptapContentSchema,
  updateDocumentSchema,
  updateShareSchema,
  userIdSchema,
} from "@/lib/validation/schemas";
import { MAX_TITLE_LENGTH } from "@/types";

const VALID_ID = "6b16a074020733c91f869390";

describe("document titles", () => {
  it("accepts a valid title", () => {
    const result = createDocumentSchema.safeParse({ title: "Quarterly plan" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Quarterly plan");
    }
  });

  it("rejects an empty title", () => {
    expect(createDocumentSchema.safeParse({ title: "" }).success).toBe(false);
  });

  it("rejects a whitespace-only title", () => {
    expect(createDocumentSchema.safeParse({ title: "   " }).success).toBe(
      false,
    );
  });

  it("rejects a title over the limit and accepts the exact limit", () => {
    const tooLong = "a".repeat(MAX_TITLE_LENGTH + 1);
    const atLimit = "a".repeat(MAX_TITLE_LENGTH);

    expect(createDocumentSchema.safeParse({ title: tooLong }).success).toBe(
      false,
    );
    expect(createDocumentSchema.safeParse({ title: atLimit }).success).toBe(
      true,
    );
  });

  it("allows an omitted title when creating a document", () => {
    expect(createDocumentSchema.safeParse({}).success).toBe(true);
  });
});

describe("Tiptap content validation", () => {
  it("accepts a valid Tiptap document", () => {
    const content = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Hello" }],
        },
      ],
    };

    expect(tiptapContentSchema.safeParse(content).success).toBe(true);
  });

  it("rejects non-document content", () => {
    expect(tiptapContentSchema.safeParse({ type: "paragraph" }).success).toBe(
      false,
    );
    expect(tiptapContentSchema.safeParse(null).success).toBe(false);
    expect(tiptapContentSchema.safeParse([]).success).toBe(false);
    expect(tiptapContentSchema.safeParse("doc").success).toBe(false);
  });

  it("requires an update to include a title or content", () => {
    expect(updateDocumentSchema.safeParse({}).success).toBe(false);
    expect(
      updateDocumentSchema.safeParse({ title: "Renamed" }).success,
    ).toBe(true);
    expect(
      updateDocumentSchema.safeParse({
        content: { type: "doc", content: [] },
      }).success,
    ).toBe(true);
  });
});

describe("Mongo object ids", () => {
  it("accepts 24-character hex ids", () => {
    expect(documentIdSchema.safeParse(VALID_ID).success).toBe(true);
    expect(userIdSchema.safeParse(VALID_ID).success).toBe(true);
  });

  it("rejects malformed ids", () => {
    expect(documentIdSchema.safeParse("not-an-id").success).toBe(false);
    expect(documentIdSchema.safeParse(VALID_ID.slice(0, 23)).success).toBe(
      false,
    );
    expect(documentIdSchema.safeParse(`${VALID_ID}0`).success).toBe(false);
    expect(documentIdSchema.safeParse("zzzzzzzzzzzzzzzzzzzzzzzz").success).toBe(
      false,
    );
  });
});

describe("share roles", () => {
  it("accepts viewer and editor", () => {
    expect(shareRoleSchema.safeParse("viewer").success).toBe(true);
    expect(shareRoleSchema.safeParse("editor").success).toBe(true);
  });

  it("rejects owner, unknown roles, and non-strings", () => {
    expect(shareRoleSchema.safeParse("owner").success).toBe(false);
    expect(shareRoleSchema.safeParse("admin").success).toBe(false);
    expect(shareRoleSchema.safeParse(null).success).toBe(false);
  });

  it("validates grant and update payloads", () => {
    expect(
      grantShareSchema.safeParse({ userId: VALID_ID, role: "editor" }).success,
    ).toBe(true);
    expect(
      grantShareSchema.safeParse({ userId: "bad", role: "editor" }).success,
    ).toBe(false);
    expect(
      grantShareSchema.safeParse({ userId: VALID_ID, role: "owner" }).success,
    ).toBe(false);
    expect(updateShareSchema.safeParse({ role: "viewer" }).success).toBe(true);
    expect(updateShareSchema.safeParse({ role: "owner" }).success).toBe(false);
  });
});

describe("login payload", () => {
  it("accepts a valid demo user id and rejects malformed input", () => {
    expect(loginSchema.safeParse({ userId: VALID_ID }).success).toBe(true);
    expect(loginSchema.safeParse({ userId: "123" }).success).toBe(false);
    expect(loginSchema.safeParse({}).success).toBe(false);
  });
});

describe("import payload", () => {
  it("accepts a supported file within limits", () => {
    expect(
      importDocumentSchema.safeParse({
        fileName: "notes.md",
        content: "# Hello",
      }).success,
    ).toBe(true);
  });

  it("rejects empty content", () => {
    expect(
      importDocumentSchema.safeParse({
        fileName: "notes.md",
        content: "",
      }).success,
    ).toBe(false);
  });

  it("rejects content over 2 MB", () => {
    const result = importDocumentSchema.safeParse({
      fileName: "notes.txt",
      content: "a".repeat(MAX_IMPORT_BYTES + 1),
    });

    expect(result.success).toBe(false);
  });
});
