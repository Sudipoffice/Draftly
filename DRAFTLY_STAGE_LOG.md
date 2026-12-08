# Draftly — Stage Log

Progress log for the Draftly take-home assignment.
Kept inside the project directory. Update at the end of every stage.

- Project path: `/Users/sudipmandal/Desktop/Full Stack - DSA/Draftly`
- Log path: `Draftly/DRAFTLY_STAGE_LOG.md`
- Assignment timebox: 4–6 hours
- Stack: Next.js (App Router) + TypeScript + Tailwind + Tiptap + MongoDB/Mongoose + Vitest

---

## Stage 0 — Environment Inspection & Project Preparation

Status: COMPLETE (awaiting approval to start Level 1)

### Environment findings

| Item | Result |
|---|---|
| Workspace | `Draftly/` was empty — no existing project or code to preserve |
| Node.js | v20.17.0 (meets Next 16 requirement >=20.9.0) |
| npm | 10.8.2 |
| Git | 2.47.0 — clean repo initialized **inside** `Draftly/`, no commit yet |
| OS | macOS (darwin), zsh |
| Next.js | 16.5.0 (App Router, Turbopack) |
| React | 19.3.1 |
| Tailwind | 4.3.3 via `@tailwindcss/turbopack` (v4, no PostCSS config) |
| ESLint | ^10 + eslint-config-next |
| Build | `npm run build` passes, no warnings |
| AI environment | opencode coding agent |
| Local LLM | Ollama 0.32.13 with `qwen2.5-coder:3b` |
| VS Code AI extensions | none detected (no Copilot/Continue/Codeium/Tabnine) |

### Project structure created

```
Draftly/
  app/{layout.tsx, page.tsx, globals.css, favicon.ico}
  public/
  .env.example        (placeholders only)
  .env.local          (local dev values, gitignored, never printed)
  .gitignore          (patched to allow .env.example)
  next.config.ts      (cacheComponents, partialPrefetching, turbopack.root)
  tsconfig.json  eslint.config.mjs  package.json  package-lock.json  AGENTS.md
```

### MongoDB status

- Atlas: **NOT configured** (no URI present initially).
- Local MongoDB 8.2.4 started on `127.0.0.1:27017`; ping returned `ok:1`.
- `.env.local` contains local URI + generated `SESSION_SECRET` (gitignored, values not shown).
- Deployment will switch `MONGODB_URI` to an Atlas M0 free cluster.

Atlas free setup (for deployment later):
1. cloud.mongodb.com → Create → M0 Free cluster.
2. Database Access → add DB user (password auth).
3. Network Access → allow `0.0.0.0/0` for Vercel (or Vercel egress IPs).
4. Connect → Drivers → copy `mongodb+srv://.../draftly` URI.
5. Put it in `.env.local` and Vercel env vars. Never paste it in chat.

### Decisions

- Use existing local `mongod` + `~/.mongodb/data` for development.
- `git init` a clean repo scoped to `Draftly/`.
- Support a single `MONGODB_URI` env var for local and Atlas.

### Missing dependencies (for Level 1, not yet installed)

- Runtime: `mongoose`, `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`,
  `@tiptap/extension-underline`, `lucide-react`, `jose`, `zod`.
- Dev: `vitest`.

### Exact commands

```bash
# start local MongoDB (if not running)
mongod --dbpath ~/.mongodb/data --bind_ip 127.0.0.1 --port 27017

# app
npm run dev
npm run build
npm run lint
```

---

## Stage 1 — Level 1 Foundation

Status: COMPLETE — build and lint pass; verified

### Dependencies added

`mongoose@8.24.12`, `@tiptap/react@3.35.2`, `@tiptap/pm@3.35.2`,
`@tiptap/starter-kit@3.35.2`, `lucide-react@1.88.0`, `jose@6.3.0`, `zod@4.6.7`.
(Underline ships inside Tiptap v3 StarterKit, so no separate package.)

### Files created

```
types/index.ts                         shared DTO + Tiptap content types
models/User.ts                         User schema (unique email)
models/Document.ts                     Document schema (Tiptap JSON, ownerId, timestamps)
lib/db/connect.ts                      cached Mongoose connection
lib/db/seed.ts                         idempotent seed of 3 demo users
lib/auth/session.ts                    jose HS256 signed HTTP-only cookie
lib/auth/current-user.ts               server-side current user resolution
lib/permissions/document.ts            owner-only canView/canEdit (L2 extends)
lib/services/users.ts                  list demo users / find by id
lib/services/documents.ts              list/create/get/update with access checks
lib/validation/schemas.ts              zod schemas (ids, title, Tiptap JSON, size cap)
lib/api/http.ts                        JSON error + safe body helpers
lib/utils/{cn,format}.ts               class merge, initials, date, word count
app/api/auth/users/route.ts            GET demo users (seeds)
app/api/auth/session/route.ts          GET session / POST sign-in / DELETE sign-out
app/api/documents/route.ts             GET list own docs / POST create
app/api/documents/[id]/route.ts        GET one / PATCH title+content
app/login/page.tsx                     login shell
app/dashboard/page.tsx                 dashboard (server)
app/dashboard/loading.tsx              skeleton
app/document/[id]/page.tsx             editor page / 403 state
app/document/[id]/loading.tsx          skeleton
app/not-found.tsx                      global 404
app/page.tsx                           session-based redirect
app/layout.tsx, app/globals.css        metadata, fonts, design tokens, editor styles
components/auth/{LoginForm,LoginPanel}.tsx
components/layout/{Brand,Sidebar,DashboardShell,UserMenu}.tsx
components/dashboard/{DocumentCard,DashboardWorkspace}.tsx
components/editor/{DocumentEditor,EditorToolbar}.tsx
components/ui/{Button,Avatar,Spinner}.tsx
```

### Architecture

- Server Components read the signed cookie, resolve the user from MongoDB, and
  load documents; client components handle interaction and fetch the JSON API.
- Every protected route re-derives the user from the cookie. No client-supplied
  `userId` is trusted for authorization (only the demo sign-in endpoint accepts
  a chosen seeded id to establish the session).
- Owner-only access is enforced in the service layer (`canViewDocument` /
  `canEditDocument`), so it applies to both API and page loads.
- Autosave: 900 ms debounce, versioned save loop prevents stale writes and
  coalesces edits made while a request is in flight; visible retry on failure;
  best-effort flush on unmount.
- `cacheComponents` is enabled, so session-reading pages use `export const
  instant = false`; the login page loads demo users client-side to avoid
  prerender-time `Date.now()`.

### Verification (executed)

`npm run build` → passes; `npm run lint` → passes; no server errors in a fresh
dev log. API smoke tests with cookie jars:

| Check | Result |
|---|---|
| Unauthenticated `GET /api/documents` | 401 |
| Sign in as Sudip | 200, user returned |
| Create document | 201, owner = Sudip |
| PATCH title + rich-text JSON | 200, persisted |
| Re-GET after update | title + heading node persisted |
| Alex list | 0 documents (no Sudip docs) |
| Alex GET/PATCH Sudip doc | 403 / 403 |
| Empty title / non-doc content | 400 |
| Dashboard as Sudip | renders “Welcome back, Sudip” + docs |
| Dashboard as Alex | does not render Sudip docs |
| Document page as Alex | “You do not have access” |

Test documents were deleted afterwards; the local dashboard starts empty.

### Known limitations

- Formatting/typing interactions were not automated with a browser E2E tool;
  the editor page, persistence API, and save loop were verified, but do a quick
  manual typing test in the browser.
- `redirect()` / `notFound()` under Next 16 PPR return HTTP 200 with a streamed
  redirect/404 payload; the browser still navigates correctly.
- Import, sharing, permissions beyond owner, tests, docs, deployment are
  deliberately not part of Level 1.

### How to test

```bash
# terminal 1 (if MongoDB is not running)
mongod --dbpath ~/.mongodb/data --bind_ip 127.0.0.1 --port 27017

# terminal 2
npm run dev      # http://localhost:3000
```

Open `/login`, pick Sudip, create a document, type and use the toolbar, rename
the title, wait for “Saved”, refresh and confirm content persists. Use the user
menu (bottom-left) to switch to Alex and confirm the document is not visible.

---

## Stage 2 — Level 2 Product Functionality

Status: COMPLETE — 2A sharing/RBAC, 2B import, 2C delete + sign-out; build and lint pass.

Planned scope: TXT/Markdown import, ownership, sharing with seeded users,
viewer/editor permissions, My Documents / Shared With Me, backend authorization.

### Stage 2A — Sharing & Role-Based Access Control (complete)

Status: COMPLETE — build and lint pass; verified with cookie-jar API tests and
server-rendered page checks.

#### Files added

```
models/DocumentShare.ts                       share schema: unique (documentId,userId), role enum, timestamps
lib/services/shares.ts                        list/grant/update/revoke with discriminated results
app/api/documents/shared/route.ts             GET documents shared with the current user
app/api/documents/[id]/shares/route.ts        GET collaborators / POST grant (owner only)
app/api/documents/[id]/shares/[userId]/route.ts  PATCH role / DELETE revoke (owner only)
components/sharing/ShareModal.tsx             owner-only invite + role change + revoke dialog
```

#### Files changed

```
types/index.ts                    DocumentAccessRole (+ role on DocumentDTO), CollaboratorDTO
lib/permissions/document.ts       role helpers: canView/canEditContent/canRename/canManageSharing
lib/validation/schemas.ts         userId, shareRole, grantShare, updateShare schemas
lib/services/documents.ts         role resolution, accessible/owned/shared listing, role-aware updates
app/dashboard/page.tsx            ?view=shared support, owned/shared props, sidebar active state
components/dashboard/DashboardWorkspace.tsx   home / my documents / shared views, role-aware search
components/dashboard/DocumentCard.tsx         role badges (Owner / Editor / Viewer) + "Shared by"
components/layout/Sidebar.tsx     "Shared With Me" link (removed "Soon" placeholder)
components/editor/DocumentEditor.tsx          role-aware editor, role badge, Share button, 403 banner
```

#### Access model

- Effective role is always derived server-side: ownership first, then a
  `DocumentShare` record. Client-supplied ids/roles are never trusted.
- `owner`: view, edit content, rename title, manage sharing.
- `editor`: view + edit content; cannot rename or manage sharing.
- `viewer`: view only; editor is read-only and does not autosave.
- Non-collaborators: `403` on API and a "You do not have access" page.
- Dashboard: Home merges owned + shared; My Documents shows owned only;
  Shared With Me shows collaborator docs with owner name and role.
- Share dialog: owner-only; lists owner + collaborators, invites remaining
  seeded users, changes roles, revokes access; handles 400/403/404/409 errors.
- Editor-page load detects revoked access; a failed autosave returns 403 and
  shows a non-destructive "your access may have changed" banner.

#### API status mapping

| Case | Status |
|---|---|
| Unauthenticated | 401 |
| Invalid ids / role | 400 |
| Non-owner sharing calls | 403 |
| Missing document/share/user | 404 |
| Granting a user who already has access | 409 |
| Successful grant | 201 |

#### Verification (executed)

`npm run build` → passes (after adding `connection()` to the shared-list route
so it is not prerendered); `npm run lint` → passes. Cookie-jar smoke tests with
Sudip (owner), Alex, and Sarah:

| Check | Result |
|---|---|
| Grant Alex viewer / Sarah editor | 201 each |
| Grant Alex again | 409 |
| Owner list collaborators | owner + Alex (viewer) + Sarah (editor) |
| Non-owner (Alex) list collaborators | 403 |
| Alex `GET /api/documents/shared` | doc with `role: viewer`, owner Sudip |
| Alex PATCH content or title as viewer | 403 / 403 |
| Promote Alex to editor | 200 |
| Alex PATCH content as editor | 200 (persisted) |
| Alex PATCH title as editor | 403 |
| Revoke Alex → Alex GET document | 200 → 403 |
| Revoke owner / invalid role / unauth shared | 400 / 400 / 401 |
| Sarah dashboard `?view=shared` | shows Shared With Me + doc + Editor badge |
| Alex viewer document page | renders "View only", "Read-only access", no Share button |
| Sarah editor document page | renders "Can edit", no Share button |
| Sudip owner document page | renders Owner badge + Share button |

Test document and its shares were removed from MongoDB afterwards.

#### Remaining for Stage 2B

- TXT/Markdown file import (upload → document content) with validation/size cap.
- Optional: strip document `content` from dashboard listing payloads (cards only
  need metadata) to reduce RSC payload size.

### Stage 2B — TXT / Markdown Import (complete)

Status: COMPLETE — verified end to end; 2 MB limit, drag-and-drop dialog.

#### Files added

```
lib/import/constants.ts            2 MB limit, accepted extensions, name/title helpers
lib/import/convert.ts              dependency-free TXT/Markdown → Tiptap JSON converter
lib/import/validate.ts             binary/unreadable-text detection
app/api/documents/import/route.ts  POST import: auth, validate, convert, create
components/import/ImportDialog.tsx drag-and-drop upload dialog with states
```

#### Files changed

```
lib/validation/schemas.ts          importDocumentSchema (name <=255, content <=2 MB)
lib/services/documents.ts          createDocument accepts optional initial content
components/dashboard/DashboardWorkspace.tsx  Import File action opens the dialog
components/editor/DocumentEditor.tsx          heading levels [1,2,3]
components/editor/EditorToolbar.tsx           H3 button
app/globals.css                    h3, blockquote, pre/code, hr styling
DRAFTLY_STAGE_LOG.md               this log
```

#### Behavior

- Dashboard (Home / My Documents) shows **Import File** beside **New Document**.
- The dialog supports click-to-pick and drag-and-drop, displays supported formats
  and the 2 MB limit, shows the selected file with size, disables controls while
  importing, shows clear errors, then shows a success state before opening the
  new document.
- Accepts `.txt`, `.md`, `.markdown`; extension is checked on the client **and**
  server. The browser MIME type is ignored.
- Limit is 2 MB of UTF-8 content, enforced by byte length on the server
  (413 if a multi-byte payload exceeds it). Empty, whitespace-only, and
  binary/control-character files are rejected with 400.
- File text is POSTed as JSON `{ fileName, content }` and converted server-side;
  the original file is never stored. The session user is the owner; no client
  owner/document id is accepted.
- Document title = file name without extension (capped at 200 chars; fallback
  "Imported document").
- Markdown: ATX headings `#`/`##`/`###`, paragraphs, bold, italic,
  strikethrough, inline code, safe links (http/https/mailto/relative/#), bullet
  and ordered lists, blockquotes, fenced code blocks with language, horizontal
  rules, escapes. Raw HTML is treated as text, never injected.
- TXT: blank-line-separated paragraphs; consecutive lines become one paragraph
  with `hardBreak` nodes, so no empty nodes are created.
- No new dependencies; the converter is pure and shared by the API route.

#### Verification (executed)

`npm run lint` → passes; `npm run build` → passes. Cookie-jar API tests:

| Check | Result |
|---|---|
| Unauthenticated import | 401 |
| Unsupported `.pdf` | 400 |
| Empty / whitespace-only file | 400 / 400 |
| Content over 2 MB | 400 (“2 MB max”) |
| Binary content (NUL/control chars) | 400 |
| Import `plain-notes.txt` | 201, owner = Sudip, 3 paragraphs, hardBreak preserved |
| Import `guide.md` | 201, title `guide` |
| Markdown headings | levels 1, 2, 3 |
| Inline marks | bold, italic, code, link (href kept) |
| Lists | bulletList (2 items), orderedList (2 items) |
| Edit imported doc via PATCH | 200, heading/body persisted on re-GET |
| Imported docs on dashboard | plain-notes, guide visible in My Documents |
| H3 toolbar + edited content | render on document page |
| Sharing regression | Alex viewer: GET 200, PATCH 403, collaborator list 403, appears in Shared With Me; revoke → 403 |

Test documents and shares were removed from MongoDB afterwards.

#### Deferred (not blocking)

- Strip document `content` from dashboard listing payloads so cards only carry
  metadata; reduces the RSC payload for large documents.
- Markdown edges not covered: nested lists, tables, images (alt text kept),
  setext headings, HTML blocks.

### Stage 2C — Review fixes: delete document + sign-out discoverability

Status: COMPLETE — build, lint, and API tests pass.

#### Added

```
components/documents/DeleteDocumentDialog.tsx  shared confirm dialog
DELETE /api/documents/[id]                     owner-only delete + cascade of shares
```

#### Behavior

- Sign out was already available from the dashboard user menu (bottom-left on
  desktop, top-right on mobile) via "Sign out"; the editor page now also has a
  dedicated sign-out icon in its header.
- Owners can delete a document from either the dashboard card (trash icon,
  hover/focus) or the editor header. A confirmation dialog warns that the
  document and all collaborator access are permanently removed.
- Deletion is owner-only server-side (editors/viewers get 403); deleting a
  document also deletes its `DocumentShare` records. Non-members get 404.

#### Verification (executed)

| Check | Result |
|---|---|
| Editor/viewer DELETE | 403 |
| Owner DELETE | 200, document gone (GET 404), shares cascade-deleted |
| Unauthenticated DELETE | 401 |
| Sign out clears cookie | cookie removed, next API call 401 |

Note: the session is a signed stateless JWT, so sign-out clears the browser
cookie; an already-copied token would remain valid until expiry. Acceptable for
the demo auth model.

---

## Stage 3 — Automated Testing & Quality Assurance

Status: COMPLETE — 58 tests passing; build and lint pass.

### Test setup

- Vitest `4.1.12` was already installed; no new dependencies added.
- `vitest.config.mts` (ESM so Vitest 4 can load it): Node environment, `@` alias,
  includes `tests/**/*.test.ts`.
- Scripts: `npm test` → `vitest run`, `npm run test:watch` → `vitest`.
- Unit tests are pure and never open a MongoDB connection.

### Files created

```
vitest.config.mts
tests/permissions.test.ts         role matrix, ownership precedence, invalid roles
tests/validation.test.ts          Zod title/Tiptap/id/share/import schemas
tests/import-convert.test.ts      TXT/Markdown → Tiptap, safety, malformed input
tests/import-validation.test.ts   extensions, empty/oversize/binary, title helpers
```

### Files modified

```
package.json                       test / test:watch scripts
lib/permissions/document.ts        pure resolveDocumentRole + invalid-role hardening
lib/services/documents.ts          uses resolveDocumentRole (owner precedence)
lib/import/validate.ts             shared validateImportContent + binary detection
app/api/documents/import/route.ts  uses shared validator + early Content-Length cap
components/editor/DocumentEditor.tsx  explicit canEdit = owner || editor
DRAFTLY_STAGE_LOG.md               this log
```

### Coverage (58 tests, 4 files)

- **Permissions:** owner/editor/viewer/unrelated matrix for view, edit, rename,
  and sharing; owner precedence over shares; missing, revoked (null), and invalid
  share roles denied.
- **Validation:** valid/empty/whitespace/over-limit titles; valid and invalid
  Tiptap docs; required update fields; 24-hex ids; share roles (owner rejected);
  grant/update/login/import payloads; 2 MB import limit.
- **Import conversion:** plain-text paragraphs, hard breaks, blank-line handling,
  BOM/CRLF, empty input, H1–H3 (deeper clamped), bold/italic/code/links, safe vs
  unsafe link targets, bullet/ordered lists, blockquote/fence/hr, raw HTML kept
  as inert text, unclosed fence, table-like malformed input, extension dispatch.
  Output nodes are checked against the editor’s allowed node types.
- **Import request validation:** case-insensitive extensions, unsupported types,
  empty/whitespace, >2 MB, UTF-8 byte measurement, NUL/control-character files,
  filename→title derivation.

### Quality review findings and fixes

1. `canViewDocument` previously treated any non-null value as viewable. It now
   accepts only `owner`/`editor`/`viewer`, and corrupt share roles resolve to
   `null` (defense in depth).
2. Import validation was embedded in the route. It is now a pure shared function
   (`validateImportContent`), enabling tests and keeping the route thin.
3. Added an early `Content-Length` guard so oversized import bodies are rejected
   before JSON parsing; the 2 MB content check still runs afterwards.
4. Editor editability was `role !== "viewer"`; now explicitly `owner` or `editor`.
5. No `any` types found; all permission enforcement remains server-side; autosave
   still uses versioned saves (in-flight edits coalesce, failures surface Retry).

### Verification (executed)

| Command | Result |
|---|---|
| `npm test` | 4 files, 58 passed, 0 failed |
| `npm run build` | passes (TypeScript + production build) |
| `npm run lint` | passes, no warnings |

Post-refactor smoke tests (cookie jars): markdown import still creates
heading/paragraph/list; shared editor can edit content but is blocked from
renaming (403); empty import 400; oversized request 413; delete returns 404 after.

### Remaining risks / untested areas

- No MongoDB-backed integration tests; service/API behavior is covered by the
  manual cookie-jar checks recorded in Stages 1–2.
- No browser E2E: drag-and-drop, modal interactions, and the autosave hook are
  not automated. Autosave coalescing was reviewed but is not unit-tested.
- Markdown edges (nested lists, tables, setext headings) remain unsupported.
- Deployment/documentation/walkthrough items are not part of this testing stage.


---

## Stage 4 — UI/UX Polish, Accessibility & Final QA

Status: COMPLETE — 58 tests passing; build and lint pass; owner/editor/viewer
and import/delete regression journeys re-verified.

### Goals delivered

- Mobile navigation: a compact Home / My Documents / Shared bar now appears
  below the mobile header. The user menu in the mobile header opens downward and
  right-aligned instead of rendering off-screen above the header.
- Accessibility: dashboard "Skip to content" link, `aria-labelledby` on all
  dialogs, live-region save/status feedback, visible focus rings on custom icon
  buttons/links/selects, `role="toolbar"` on the formatting bar, a visible
  keyboard focus indicator for the editor surface, and a
  `prefers-reduced-motion` rule.
- Sharing: removed the duplicate owner block (the owner is already the first row
  under "People with access"), added an inline "Remove access?" confirmation
  before revoking, guarded Escape/backdrop close while a mutation is in flight,
  added Retry for a failed sharing-settings load, and announced success/errors.
- Import: dialog is height-capped and scrollable on short screens, focuses the
  file picker when opened, and uses a labelled dialog with live success/error
  states. Empty dashboards now also offer Import File next to New Document.
- Dashboard/editor polish: consistent metadata contrast, larger/always-visible
  card affordances on touch, compact save-error state on narrow screens,
  icon-only Share button on phones, safer wrapping for long words in the editor,
  and a loading skeleton that matches the full shell (sidebar, mobile header,
  nav, content).

### Files changed

```
app/globals.css                              focus + reduced-motion + wrap rules
app/login/page.tsx                           muted-footer contrast
app/not-found.tsx                            focus ring
app/dashboard/loading.tsx                    shell-shaped skeleton
components/layout/DashboardShell.tsx         skip link, mobile nav, menu placement
components/layout/Sidebar.tsx                focus rings + MobileNav
components/layout/UserMenu.tsx               dropdown placement, chevrons, focus
components/dashboard/DashboardWorkspace.tsx  focus, contrast, empty-state import
components/dashboard/DocumentCard.tsx        contrast, touch affordance
components/documents/DeleteDocumentDialog.tsx  labelled alert dialog, autofocus cancel
components/sharing/ShareModal.tsx            revoke confirm, retry, labels, focus guard
components/import/ImportDialog.tsx           labelled dialog, max height, autofocus
components/editor/DocumentEditor.tsx         responsive header/save state, focus, live status
components/editor/EditorToolbar.tsx          toolbar semantics + focus rings
DRAFTLY_STAGE_LOG.md                         this entry
```

No API contracts, permissions, autosave behavior, or database models changed.
No new dependencies.

### Verification (executed)

| Command | Result |
|---|---|
| `npm test` | 4 files, 58 passed, 0 failed |
| `npm run build` | passes (TypeScript + production build) |
| `npm run lint` | passes, no warnings |

Regression journeys (cookie jars against the running dev server):

| Check | Result |
|---|---|
| Owner creates document and grants Alex editor / Sarah viewer | 201 each |
| Editor (Alex) updates content | 200 |
| Editor (Alex) attempts rename | 403 |
| Viewer (Sarah) attempts content update | 403 |
| Viewer (Sarah) attempts delete | 403 |
| Viewer shared listing | 200 |
| Alex imports `stage4.txt` | 201, opens as editable document |
| Oversized import body | rejected with 2 MB error |
| Owner deletes imported and main docs | 200 each; collaborator GET now 404 |
| Dashboard server render | contains skip link, mobile nav, Import/New actions |

Test documents and shares created for this check were deleted afterwards.
Browser-only interactions (drag-and-drop, modal focus trapping, touch layouts)
are still covered by code review and markup checks rather than an automated
E2E tool.

---

## Stage 4A — UI Corrections and Editor Improvements

Status: COMPLETE — title edit mode, sequential default titles, text-size
formatting, and New Document state fix verified; 70 tests passing; build and
lint pass.

### Root causes and fixes

1. **Always-editable title:** the header rendered a permanent input and title
   changes were folded into the content autosave. The title is now committed
   text with an owner-only pencil. Editing uses a separate draft and a
   title-only `PATCH`; Enter saves, Escape/cancel restores, empty values are
   blocked, a spinner shows while saving, and errors keep the draft with an
   alert. Content autosave now sends content only, so a rename cannot be
   overwritten by an in-flight content save.
2. **Duplicate default titles:** `createDocument` hardcoded
   `"Untitled document"`. A server-side allocator now derives the smallest free
   `Untitled document N` from the owner’s existing titles. Explicit titles and
   imported filenames remain unchanged. Default creations are serialized per
   owner in-process to avoid duplicate numbers from concurrent requests.
3. **No text-size control:** StarterKit does not include font-size formatting.
   A small custom Tiptap `fontSize` mark was added with an allowlist of
   `12/14/16/18/20/24/28/32px`. It only parses/renders safe allowlisted pixel
   values, preserves other marks, and is exposed as a toolbar dropdown. Choosing
   16px removes the mark (default body size). Current size is derived from the
   cursor/selection attributes.
4. **Stuck New Document button:** the success path navigated without resetting
   `creating`, and the dashboard client instance can be reused on return. State
   now resets in `finally`, plus a synchronous ref prevents duplicate requests
   before React re-renders.

### Files changed

```
lib/services/default-title.ts                 pure sequential-name allocator
lib/services/documents.ts                     default title query + per-owner create lock
lib/editor/font-size.ts                       allowlist, normalization, safe CSS helper
components/editor/extensions/font-size.ts     restricted Tiptap mark
components/editor/EditorToolbar.tsx           text-size dropdown + current-size state
components/editor/DocumentEditor.tsx          explicit title edit mode; content-only autosave
components/dashboard/DashboardWorkspace.tsx   reset creating + duplicate-request guard
package.json / package-lock.json              declare direct @tiptap/core dependency
tests/default-title.test.ts                   sequential, gap, collision, parsing cases
tests/font-size.test.ts                       allowlist, unsafe CSS, normalization cases
DRAFTLY_STAGE_LOG.md                          this entry
```

No existing document JSON was migrated. Imported Markdown/TXT still produces the
same node/mark types; the new mark only appears when a user applies a size.

### Verification

| Command | Result |
|---|---|
| `npm test` | 6 files, 70 passed, 0 failed |
| `npm run build` | passes (TypeScript + production build) |
| `npm run lint` | passes, no warnings |

API checks:

| Check | Result |
|---|---|
| Create four defaults after deleting one | `Untitled document 1..4`; next reuse `2` |
| Rename/delete defaults, then create | Freed numbers reused; renamed title not counted |
| Explicit `Untitled document 3` collision | Next default skipped to `5` |
| Five concurrent default creates | `1..5`, all unique (single process) |
| Owner rename / editor rename / viewer rename | 200 / 403 / 403 |
| Editor content update | 200 |
| Owner pencil present; editor/viewer pencil absent | confirmed in SSR HTML |
| Font-size mark PATCH then GET | `fontSize { size: 24 }` persisted |

Browser verification (headless Chrome via CDP against a production build, then
test data deleted):

- New Document enabled before click, immediately after returning from a created
  document, and after a simulated create failure.
- Two rapid clicks produced exactly one creation request.
- Title: cancel and Escape restore; whitespace title is not submitted; Enter
  saves; simulated API failure keeps the draft and shows the error.
- Rename persisted after reload; title input is gone until the pencil is used.
- Text size 24px applied to selected text, persisted through autosave and reload.
- Applying size with bold/italic/underline retained all four marks; choosing
  default 16px removed only the size mark; Heading 1 retained the other marks.
- Cursor inside 24px text made the toolbar dropdown display `24`.

### Remaining limitations

- The per-owner creation lock is in-process; multiple server instances could
  still allocate the same number simultaneously. Acceptable for this demo
  deployment (single Node process).
- Dialog focus remains non-trapped as in Stage 4; this stage only changed the
  editor title flow.
- Browser checks were scripted through Chrome’s DevTools protocol rather than a
  committed Playwright suite.

## Stage 4B — Final Visual, Accessibility, and Deployment QA

### Improvements delivered

1. **Dialog focus management:** added a shared `useDialogFocus` hook that
   focuses the dialog on open, traps Tab/Shift+Tab inside it, and restores focus
   to the previously active element on close. Applied to Share, Import, and
   Delete dialogs. Delete now focuses the safe `Cancel` action instead of the
   destructive button; `autoFocus` reliance was removed.
2. **Mobile header overflow:** the mobile `UserMenu` wrapper was fixed at
   `w-52`, which could exceed a 320px viewport when combined with the brand.
   It now uses `w-40 sm:w-52`, with a shrink-proof brand and explicit gap.
3. **User menu keyboard support:** Escape closes the menu, the backdrop click
   target is no longer tabbable, and arrow/Home/End keys move focus between menu
   items.
4. **Contrast and touch targets:** interactive slate-400 icons moved to
   slate-500, search placeholders moved to slate-500, and small controls
   (search clear, rename pencil, import remove, save retry) gained larger hit
   areas.
5. **Deployment hardening:** added `X-Content-Type-Options`, `X-Frame-Options`,
   `Referrer-Policy`, and `Permissions-Policy` headers plus
   `poweredByHeader: false`. CSP was intentionally omitted because Next.js
   injects inline bootstrap scripts.
6. **README:** replaced the create-next-app boilerplate with project setup,
   scripts, environment variables, authentication caveat, and deployment notes.

### Files changed

```
lib/hooks/useDialogFocus.ts                   focus trap, initial focus, restore
components/sharing/ShareModal.tsx             refs, initial focus, contrast
components/import/ImportDialog.tsx            refs, initial focus, touch targets
components/documents/DeleteDocumentDialog.tsx safe initial focus, contrast
components/ui/Button.tsx                      forwardRef support
components/layout/DashboardShell.tsx          mobile header width fix
components/layout/UserMenu.tsx                Escape + arrow-key navigation
components/dashboard/DashboardWorkspace.tsx   placeholder/icon contrast, clear target
components/editor/DocumentEditor.tsx          rename/retry touch targets
next.config.ts                                security headers, powered-by off
README.md                                     project-specific documentation
DRAFTLY_STAGE_LOG.md                          this entry
```

### Verification

| Command | Result |
|---|---|
| `npm test` | 6 files, 70 passed, 0 failed |
| `npm run build` | passes (TypeScript + production build) |
| `npm run lint` | passes, no warnings |
| `npx tsc --noEmit` | passes |

Production-header check (`next start` on port 3001):

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), browsing-topics=()` |
| `X-Powered-By` | absent |

Headless Chrome (320px, 768px, 1280px) against the production build:

- Login, dashboard, editor header, and toolbar had no horizontal overflow at any
  tested width (`scrollWidth === innerWidth`).
- Mobile user menu fit inside a 320px viewport (`48–304px`), Escape closed it,
  ArrowDown moved focus to the next item, and the backdrop was `tabIndex={-1}`.
- Import and Share dialogs fit inside the viewport with the dialog as the
  initial focus target; Tab/Shift+Tab wrapped correctly.
- Delete dialog focused `Cancel` and trapped focus correctly.
- Escape closed Share, Import, Delete, and UserMenu.
- No new test documents or users were created; existing demo data was unchanged.

### Remaining limitations

- CSP is not enabled; adding it safely would require auditing Next.js inline
  script hashes or a nonce strategy.
- Focus trap coverage is verified through scripted CDP checks, not a committed
  browser test suite.
- The demo authentication model (choose a seeded user, no password) remains
  unsuitable for a real multi-tenant deployment.

## Stage 5 — Submission Documentation & Deployment Preparation

### Documentation created

- `ARCHITECTURE.md`: high-level request flow, App Router structure, layer
  separation, MongoDB models/relationships, demo sessions, permission matrix,
  editor/autosave behavior, import pipeline, engineering trade-offs, Mermaid
  diagrams, and known limitations.
- `AI_WORKFLOW.md`: recorded the verified AI tooling (`opencode` with Ollama
  `qwen2.5-coder:3b`, plus ChatGPT for planning/review), staged workflow,
  human review responsibilities, safeguards, and workflow limitations.
- `SUBMISSION.md`: feature summary, stack, local setup, demo-user explanation,
  known limitations, pending deployment/video placeholders, and next steps.
- `README.md`: added links to the new documentation set.

All documentation was checked against the implementation. No feature was
claimed without a corresponding implementation or prior verification. No
deployment URL or walkthrough video URL was invented.

### Deployment configuration verification

| Check | Result |
|---|---|
| Required env vars | `MONGODB_URI`, `SESSION_SECRET`; `.env.example` contains both with placeholders only |
| `.env.local` ignored | Yes, by `.gitignore` rule `.env*` with `!.env.example` |
| Secret scan | No non-placeholder MongoDB URI or populated `SESSION_SECRET` found outside ignored env files |
| Tracked env files | None |
| Session cookie | HTTP-only, `sameSite=lax`, `secure` in production, 7-day expiry |
| Session secret validation | Missing or shorter than 16 characters throws |
| Seed users | `$setOnInsert` upsert by email; per-process in-flight promise; safe to repeat |
| Security headers | Present in production response; `X-Powered-By` absent |
| Vercel/Atlas readiness | Compatible Next.js app with `MONGODB_URI`; no deployment performed |

### Verification executed

| Command | Result |
|---|---|
| `npm test` | 6 files, 70 passed, 0 failed |
| `npm run build` | passes (TypeScript + production build) |
| `npm run lint` | passes, no warnings |
| `npx tsc --noEmit` | passes |

`git status` shows the repository's project files as untracked because no commit
has been created yet. `node_modules`, `.next`, `next-env.d.ts`,
`tsconfig.tsbuildinfo`, and `.env.local` are ignored. No unexpected generated
files or committed secrets were found.

### Remaining items

- Deploy to Vercel with MongoDB Atlas and replace the pending URLs in
  `SUBMISSION.md`.
- Record and link the walkthrough video.
- The demo authentication and in-process title-allocation lock remain
  demo-only limitations documented in `ARCHITECTURE.md` and `SUBMISSION.md`.
