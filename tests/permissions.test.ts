import { describe, expect, it } from "vitest";

import {
  canEditContent,
  canManageSharing,
  canRenameDocument,
  canViewDocument,
  isDocumentOwner,
  resolveDocumentRole,
} from "@/lib/permissions/document";
import type { DocumentAccessRole, ShareRole } from "@/types";

const OWNER_ID = "6b16a074020733c91f869390";
const OTHER_ID = "6b16a074020733c91f869391";
const document = { ownerId: OWNER_ID };

function expectPermissions(
  role: DocumentAccessRole | null,
  expected: { view: boolean; edit: boolean; rename: boolean; share: boolean },
) {
  expect(canViewDocument(role)).toBe(expected.view);
  expect(canEditContent(role)).toBe(expected.edit);
  expect(canRenameDocument(role)).toBe(expected.rename);
  expect(canManageSharing(role)).toBe(expected.share);
}

describe("document permissions", () => {
  it("lets an owner view, edit, rename, and manage sharing", () => {
    expectPermissions("owner", {
      view: true,
      edit: true,
      rename: true,
      share: true,
    });
  });

  it("lets an editor view and edit but not rename or share", () => {
    expectPermissions("editor", {
      view: true,
      edit: true,
      rename: false,
      share: false,
    });
  });

  it("lets a viewer view only", () => {
    expectPermissions("viewer", {
      view: true,
      edit: false,
      rename: false,
      share: false,
    });
  });

  it("grants nothing to a user without a role", () => {
    expectPermissions(null, {
      view: false,
      edit: false,
      rename: false,
      share: false,
    });
  });

  it("denies everything for an invalid role value", () => {
    const invalidRole = "admin" as unknown as DocumentAccessRole;

    expectPermissions(invalidRole, {
      view: false,
      edit: false,
      rename: false,
      share: false,
    });
  });
});

describe("ownership detection", () => {
  it("matches string ids and ObjectId-like values", () => {
    expect(isDocumentOwner(OWNER_ID, document)).toBe(true);
    expect(
      isDocumentOwner(OWNER_ID, {
        ownerId: { toString: () => OWNER_ID },
      }),
    ).toBe(true);
  });

  it("does not match other users or missing owner ids", () => {
    expect(isDocumentOwner(OTHER_ID, document)).toBe(false);
    expect(isDocumentOwner(OWNER_ID, { ownerId: undefined })).toBe(false);
  });
});

describe("role resolution", () => {
  it("always resolves the owner as owner, ignoring share records", () => {
    expect(resolveDocumentRole(OWNER_ID, document, "viewer")).toBe("owner");
    expect(resolveDocumentRole(OWNER_ID, document, "editor")).toBe("owner");
    expect(resolveDocumentRole(OWNER_ID, document, null)).toBe("owner");
  });

  it("returns an explicit share role for non-owners", () => {
    expect(resolveDocumentRole(OTHER_ID, document, "editor")).toBe("editor");
    expect(resolveDocumentRole(OTHER_ID, document, "viewer")).toBe("viewer");
  });

  it("grants no access without a share record", () => {
    expect(resolveDocumentRole(OTHER_ID, document, null)).toBeNull();
  });

  it("ignores invalid or corrupt share roles", () => {
    expect(
      resolveDocumentRole(
        OTHER_ID,
        document,
        "owner" as unknown as ShareRole,
      ),
    ).toBeNull();
    expect(
      resolveDocumentRole(
        OTHER_ID,
        document,
        "admin" as unknown as ShareRole,
      ),
    ).toBeNull();
  });
});
