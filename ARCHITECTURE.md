# Draftly Architecture

Draftly is a small collaborative document editor. The implementation is a
single Next.js App Router application backed by MongoDB, with TipTap providing
the editor and JSON document format.

## High-level architecture

```mermaid
flowchart LR
    Browser[Browser]

    subgraph Next["Next.js App Router (single deployment)"]
        Pages["Server Pages<br/>app/dashboard<br/>app/document/[id]<br/>app/login"]
        Client["Client Components<br/>DashboardWorkspace<br/>DocumentEditor<br/>ShareModal / ImportDialog"]
        API["Route Handlers<br/>app/api/auth/*<br/>app/api/documents/*"]
        Auth["Auth helpers<br/>session + current-user"]
        Services["Service layer<br/>lib/services/*"]
        Permissions["Permission helpers<br/>lib/permissions/document.ts"]
        Validation["Zod schemas<br/>lib/validation/schemas.ts"]
        Import["Import pipeline<br/>lib/import/*"]
        DB["Mongo connection cache<br/>lib/db/connect.ts"]
    end

    Mongo[(MongoDB<br/>User / Document / DocumentShare)]

    Browser -->|page request| Pages
    Browser -->|client navigation| Client
    Client -->|fetch JSON| API
    Pages --> Auth
    Pages --> Services
    API --> Auth
    API --> Validation
    API --> Services
    API --> Import
    Auth --> DB
    Services --> Permissions
    Services --> DB
    Import --> Services
    DB --> Mongo
```

The app deliberately keeps one process and one database. There is no separate
backend service, queue, cache, or real-time socket server.

## Request flow

### Server-rendered page request

1. The browser requests `/dashboard` or `/document/[id]`.
2. The App Router page calls `getCurrentUser()`.
   - `getSessionUserId()` reads the `draftly_session` HTTP-only cookie and
     verifies its HS256 JWT with `jose`.
   - `current-user.ts` validates the subject as an ObjectId and loads the user.
3. Unauthenticated users are redirected to `/login`; authenticated users are
   redirected away from `/login`.
4. The page calls a service in `lib/services/`.
5. The service opens the cached Mongoose connection and queries MongoDB.
6. Raw Mongoose data is mapped to DTOs (`DocumentDTO`, `CollaboratorDTO`,
   `PublicUser`) before reaching React components.
7. Server data is passed to client components as initial props.

### Client mutation request

1. A client component sends `fetch` JSON to an API route (for example
   `PATCH /api/documents/:id`).
2. The route resolves the session again. Client-supplied identity is never
   trusted.
3. The request body is parsed and validated with a Zod schema.
4. The route calls a service. Services resolve the actor's role from the
   database and enforce document permissions.
5. The service writes to MongoDB and returns a DTO or a typed result such as
   `not_found`, `forbidden`, or `conflict`.
6. The route maps that result to an HTTP status and JSON response.

## App Router structure

| Path | Responsibility |
| --- | --- |
| `app/page.tsx` | Redirects to `/dashboard` or `/login` |
| `app/login/page.tsx` | Sign-in screen shell; redirects authenticated users |
| `app/dashboard/page.tsx` | Loads owned/shared documents and renders the dashboard |
| `app/document/[id]/page.tsx` | Loads one authorized document; renders 404/403 states |
| `app/api/auth/session/route.ts` | Get, create, and delete the demo session |
| `app/api/auth/users/route.ts` | List the three seeded demo users |
| `app/api/documents/route.ts` | List owned documents; create a document |
| `app/api/documents/shared/route.ts` | List documents shared with the current user |
| `app/api/documents/[id]/route.ts` | Read, update, and delete a document |
| `app/api/documents/[id]/shares/route.ts` | List collaborators; grant access |
| `app/api/documents/[id]/shares/[userId]/route.ts` | Change a role; revoke access |
| `app/api/documents/import/route.ts` | Validate and import TXT/Markdown content |

`app/layout.tsx` owns global metadata and the Geist fonts. `app/globals.css`
contains Tailwind, global typography, TipTap content styles, focus styling, and
reduced-motion handling.

## Layer separation

- **UI:** `app/**/page.tsx` and `components/`. Server components handle initial
  data loading and redirects. Client components handle editing, dialogs, search,
  and fetch calls.
- **API:** `app/api/**/route.ts`. Thin HTTP adapters: authentication, request
  parsing, validation, service calls, and status mapping.
- **Services:** `lib/services/`. All document/share/user persistence and
  permission-aware operations live here.
- **Permissions:** `lib/permissions/document.ts`. Pure role-resolution and
  capability functions, covered by unit tests.
- **Validation:** `lib/validation/schemas.ts`. Shared Zod schemas for IDs,
  titles, Tiptap JSON, share roles, and import payloads.
- **Models:** `models/`. Mongoose schemas and indexes.
- **Database:** `lib/db/connect.ts`. A global connection cache reused across
  development reloads and serverless invocations in the same process.

## MongoDB models and relationships

```mermaid
erDiagram
    User ||--o{ Document : owns
    User ||--o{ DocumentShare : receives
    Document ||--o{ DocumentShare : has

    User {
        ObjectId _id
        string name
        string email UK
        date createdAt
    }

    Document {
        ObjectId _id
        string title
        mixed content
        ObjectId ownerId FK
        date createdAt
        date updatedAt
    }

    DocumentShare {
        ObjectId _id
        ObjectId documentId FK
        ObjectId userId FK
        string role
        date createdAt
        date updatedAt
    }
```

- **User:** `name`, unique lowercase `email`, `createdAt`.
- **Document:** `title` (max 200 characters), `content` (TipTap JSON stored in a
  `Mixed` field), `ownerId`, and timestamps. Indexed by
  `{ ownerId, updatedAt }`.
- **DocumentShare:** join record between a document and a non-owner user.
  `role` is restricted to `viewer` or `editor`. Unique index on
  `{ documentId, userId }`; additional index on `{ userId, updatedAt }`.

Ownership is represented by `Document.ownerId`, not by an owner row in
`DocumentShare`. Deleting a document deletes its share records in the same
service operation.

## Demo authentication and sessions

Authentication is intentionally demo-only:

1. `ensureDemoUsersSeeded()` upserts Sudip, Alex, and Sarah by email with
   `$setOnInsert`. Concurrent callers share one in-process seed promise.
2. `GET /api/auth/users` returns only those seeded demo accounts.
3. The login screen shows the accounts. Selecting one sends
   `POST /api/auth/session` with its user ID.
4. The route validates the ID, ensures the demo users exist, confirms the user
   exists, and creates a signed session.
5. `createSession()` signs a JWT with `jose` using `SESSION_SECRET`:
   HS256, subject = user ID, 7-day expiry.
6. The cookie is `draftly_session` with `httpOnly`, `sameSite=lax`,
   `secure` in production, `path=/`, and a 7-day max age.
7. `getCurrentUser()` verifies the token and reloads the user from MongoDB, so a
   deleted user does not remain authenticated.
8. `DELETE /api/auth/session` deletes the cookie.

There is no password, OAuth provider, email verification, account creation, or
role administration. Any valid ID for an existing user can create a session, and
the demo user list is intentionally public. This must not be used as production
identity.

## Permissions

Permissions are resolved server-side from the database. Ownership always wins
over a share record. Invalid or unknown share roles grant nothing.

| Capability | Owner | Editor | Viewer | No access |
| --- | --- | --- | --- | --- |
| View document | Yes | Yes | Yes | No |
| Edit content | Yes | Yes | No | No |
| Rename title | Yes | No | No | No |
| Delete document | Yes | No | No | No |
| View/manage sharing | Yes | No | No | No |

Enforcement points:

- Server pages call `getDocumentForUser()` before rendering.
- `PATCH /api/documents/:id` checks content and title separately: editors may
  update content, but only owners may update a title.
- `DELETE /api/documents/:id` requires ownership.
- All share routes require ownership; the owner cannot be added, changed, or
  revoked as a collaborator.
- Unauthenticated API requests return `401`; missing documents return `404`;
  authenticated users without a role receive `403`.

## Editor and persistence

- The document page loads one authorized `DocumentDTO` and passes it to the
  client `DocumentEditor`.
- TipTap uses `StarterKit` (headings limited to levels 1–3) plus a custom
  `FontSize` mark. The toolbar exposes bold, italic, underline, headings,
  paragraph, bullet/ordered lists, undo/redo, and an allowlisted font size
  (`12/14/16/18/20/24/28/32px`).
- Content is stored as TipTap `JSONContent` in `Document.content`.
- Viewer access renders the editor as non-editable; editors and owners can type.
- Autosave:
  - `onUpdate` stores the latest JSON and increments an edit version.
  - A 900 ms debounce schedules a content-only `PATCH`.
  - Only one save request runs at a time. If more edits arrive during a save,
    another save is triggered after it finishes.
  - A `403` marks access as lost and stops further saving; other failures show
    an error with a retry action.
  - On unmount, pending edits trigger a best-effort flush.
- Title changes are separate from content saves. Only owners see the rename
  control; the title is saved with an explicit `PATCH { title }` request. This
  avoids a content save racing with a title save.
- New documents without an explicit title receive the smallest free
  `Untitled document N` for that owner. Default creation is serialized per owner
  with an in-process promise chain.

There is no operational transform or conflict merge: if two clients edit the
same document, the last successful save wins.

## TXT/Markdown import

1. The import dialog accepts `.txt`, `.md`, and `.markdown`, and reads the file
   as text in the browser.
2. It sends JSON `{ fileName, content }` to `POST /api/documents/import`; the
   file itself is not stored or uploaded as multipart data.
3. The route:
   - rejects an oversized `Content-Length` with `413`;
   - validates the payload with Zod (file name length and a 2 MB content cap);
   - checks the extension, rejects empty content, and rejects likely binary
     content using NUL/control-character heuristics and a byte-size check;
   - converts the text to TipTap JSON;
   - creates a document titled from the file name (trimmed to 200 characters).
4. Markdown conversion is a deliberately small subset: headings (capped at
   level 3), fenced code blocks, blockquotes, bullet/ordered lists, horizontal
   rules, inline code, bold, italic, strike, links with safe URL schemes, and
   image alt text. Plain text becomes paragraphs with hard breaks.
5. It is not a full CommonMark implementation, does not preserve raw HTML, and
   does not fetch or store images.

## Engineering decisions and trade-offs

- **Server-first rendering with a thin API:** pages load data directly through
  services, while client mutations use route handlers. This avoids duplicating
  authorization logic and keeps the API surface small.
- **Service layer for authorization:** document access is resolved from
  `ownerId` and `DocumentShare` on every operation. The client cannot submit its
  own role.
- **TipTap JSON in MongoDB:** storing the editor document as `Mixed` JSON
  preserves formatting without a relational block schema. The trade-off is that
  MongoDB cannot enforce the internal content shape; Zod only verifies that the
  top-level value is a TipTap `doc` and limits its size.
- **Separate title and content updates:** the title is owner-only and explicit;
  content autosaves independently. This removed a race where a delayed content
  request could overwrite a rename.
- **Global Mongoose connection cache:** avoids reconnecting on every request and
  is safe across development hot reloads. In serverless deployments, each
  instance maintains its own cached connection.
- **In-process locks instead of distributed locks:** simple and adequate for a
  single-process demo. The default-title allocator and demo-user seed are not
  coordinated across multiple server instances.
- **Security headers without CSP:** `next.config.ts` sets
  `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and
  `Permissions-Policy`, and disables `X-Powered-By`. A CSP is omitted because
  Next.js injects inline bootstrap scripts; a safe CSP would need nonces or
  hash auditing.

## Known limitations

- **Demo authentication is not production identity.** Anyone who can reach the
  login screen can choose a seeded account. There are no passwords, sessions are
  not revocable server-side, and there is no account lifecycle management.
- **Default-title allocation is per process.** The in-process lock prevents
  duplicate numbers within one Node process, but two instances could allocate
  the same number concurrently.
- **Seed initialization is per process.** The demo-user UPSERT is safe to repeat,
  but each instance performs its own initial seed call.
- **No real-time collaboration.** Concurrent editors overwrite each other on a
  last-write-wins basis.
- **No pagination or full-text search.** Dashboard search filters the documents
  already loaded for the current view.
- **Import is a Markdown subset.** Complex Markdown, raw HTML, attachments, and
  images are not supported.
- **Automated coverage is unit-level.** Permission, validation, import, font
  size, and default-title logic are tested with Vitest. Browser flows were
  manually checked through scripted Chrome DevTools sessions, but no Playwright
  or other committed end-to-end suite exists.
- **No CSP and no deployment verification in this stage.** Deployment is
  prepared but has not been performed.
