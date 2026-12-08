# Draftly — Submission

## Project

**Draftly** is a lightweight collaborative document editor. It provides a
dashboard for owned and shared documents, a TipTap rich-text editor with
autosave, owner-controlled sharing, document deletion, and TXT/Markdown import.

## Implemented features

- Demo sign-in as one of three seeded users, in-app user switching, and sign-out.
- Dashboard views for Home, My Documents, and Shared With Me.
- Client-side search across the currently loaded document list.
- Create documents with sequential default titles (`Untitled document N`).
- Rich-text editing: bold, italic, underline, headings 1–3, paragraphs,
  bullet/ordered lists, undo/redo, and allowlisted font sizes
  (`12/14/16/18/20/24/28/32px`).
- Debounced content autosave with save/error/unsaved states and a retry action.
- Read-only viewer access and editable access for owners and editors.
- Owner-only title editing with Enter/Escape handling and empty-title validation.
- Owner-only sharing: invite a demo user as viewer or editor, change a role, or
  revoke access.
- Owner-only document deletion with confirmation.
- TXT/Markdown import up to 2 MB, including headings, lists, quotes, fenced code,
  inline formatting, safe links, and image alt text.
- Responsive dashboard/editor layouts, dialog focus trapping, keyboard-accessible
  user menu, skip link, visible focus styles, and reduced-motion support.
- Security headers and HTTP-only session cookies.

## Technology stack

- Next.js 16.5 (App Router), React 19.3, TypeScript
- Tailwind CSS 4.3
- TipTap 3.35 with StarterKit and a custom font-size mark
- MongoDB with Mongoose 8.24
- `jose` for signed session JWTs, Zod 4 for validation
- Lucide icons
- Vitest 4 for unit tests

## Local setup

Requirements: Node.js 20.9+ and a MongoDB instance (local or Atlas).

```bash
npm install
cp .env.example .env.local
```

Fill `.env.local`:

- `MONGODB_URI`: MongoDB connection string.
- `SESSION_SECRET`: a long random string. Generate one with:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The demo users are seeded
automatically on first use.

## Tests and quality checks

```bash
npm test
npm run build
npm run lint
npx tsc --noEmit
```

At the time of submission, the suite contains 6 test files and 70 passing tests.
The production build, ESLint, and TypeScript checks pass.

## Demo users and authentication

The seeded accounts are:

| Name | Email |
| --- | --- |
| Sudip | `sudip@example.com` |
| Alex | `alex@example.com` |
| Sarah | `sarah@example.com` |

Authentication is intentionally demo-only. There are no passwords. The login
screen lists the seeded accounts; selecting one sends its user ID to
`POST /api/auth/session`. The server confirms the user exists and creates a
7-day signed, HTTP-only session cookie. The demo users are upserted by email on
first use using `$setOnInsert`, so repeated calls do not overwrite existing
accounts.

This is not production identity verification. Anyone who can reach the login
screen can choose a seeded account.

## Deployment

**Deployed URL:** _Pending — to be supplied after deployment._

**Walkthrough video URL:** _Pending — to be supplied._

The repository is prepared for a Vercel deployment with MongoDB Atlas:

1. Create an Atlas cluster and database user, and allow the deployment to
   connect (for example, Vercel egress IPs or `0.0.0.0/0` for a demo).
2. Set `MONGODB_URI` and `SESSION_SECRET` in the hosting provider.
3. Build with `npm run build` and run with `npm run start`, or import the
   repository into Vercel.

Session cookies are `httpOnly`, `sameSite=lax`, and `secure` in production. The
app sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and
`Permissions-Policy`, and disables the `X-Powered-By` header. Deployment has not
been performed yet.

## Known limitations and incomplete items

- **Demo authentication only.** No passwords, OAuth, account creation, or
  server-side session revocation.
- **No deployment or walkthrough video yet.** Both URLs above are pending.
- **Default-title lock is in-process.** It prevents duplicate `Untitled document
  N` titles within one Node process, but not across multiple instances.
- **No real-time collaboration.** Concurrent edits use last-write-wins; there is
  no operational transform or conflict merge.
- **No server-side pagination or full-text search.** Dashboard search filters the
  documents already loaded for the current view.
- **Import is a Markdown subset.** Raw HTML, complex Markdown, attachments, and
  images are not supported; images become alt text.
- **No CSP.** Next.js inline bootstrap scripts would require a nonce or hash
  strategy.
- **Automated tests are unit-level.** Permission, validation, import, font-size,
  and default-title logic are covered. Browser flows were manually verified
  through scripted Chrome DevTools checks, but no Playwright/E2E suite is
  committed.
- **No API rate limiting.** Acceptable for this demo, not for public production.

## What could be improved with another 2–4 hours

- Deploy to Vercel + MongoDB Atlas and run a production smoke test with the three
  demo users.
- Add a Playwright suite covering sign-in, create/rename/autosave, sharing
  roles, deletion, and import.
- Replace the in-process default-title lock with an atomic database strategy so
  it is safe across multiple instances.
- Add optimistic concurrency/version checks for document content to detect
  conflicting edits instead of silently overwriting.
- Add a nonce-based CSP and confirm all assets load under it.
- Add pagination and debounced server-side search for larger document lists.
