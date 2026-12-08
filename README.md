# Draftly

Draftly is a collaborative document editor built with Next.js, TipTap, and
MongoDB. It includes a dashboard, autosaving rich-text editing, document
sharing with viewer/editor roles, file import, and a demo user switcher.

## Stack

- Next.js 16 (App Router) and React 19
- TypeScript and Tailwind CSS 4
- TipTap editor and MongoDB via Mongoose
- Vitest for unit tests

## Requirements

- Node.js 20.9 or newer
- A MongoDB database (local or Atlas)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and fill in both values:

   ```bash
   cp .env.example .env.local
   ```

   - `MONGODB_URI`: MongoDB connection string.
   - `SESSION_SECRET`: long random string used to sign session cookies.
     Generate one with:
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). The three demo users
   (Sudip, Alex, Sarah) are seeded automatically on first use.

## Scripts

| Command             | Purpose                         |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the development server    |
| `npm run build`     | Create a production build       |
| `npm run start`     | Run the production build        |
| `npm run lint`      | Run ESLint                      |
| `npm test`          | Run the Vitest suite once       |
| `npm run test:watch`| Run tests in watch mode         |

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): application structure, data model,
  permissions, autosave, import, and limitations.
- [AI_WORKFLOW.md](AI_WORKFLOW.md): how AI tools were used and reviewed.
- [SUBMISSION.md](SUBMISSION.md): feature summary, demo users, setup, known
  limitations, and pending deployment links.
- [DRAFTLY_STAGE_LOG.md](DRAFTLY_STAGE_LOG.md): staged implementation history and
  verification notes.

## Authentication note

Sign-in is intentionally demo-only: users select one of the seeded accounts and
never enter a password. Do not use this authentication model for a real
production deployment without adding proper identity and authorization.

## Deployment

1. Set `MONGODB_URI` and `SESSION_SECRET` in the hosting provider's environment.
2. Ensure the MongoDB instance accepts connections from the deployment.
3. Build and run:

   ```bash
   npm run build
   npm run start
   ```

The app sets conservative security headers (`X-Content-Type-Options`,
`X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`) and hides the
Next.js powered-by header. Session cookies are HTTP-only and marked secure in
production.

## Project layout

- `app/`: routes, layouts, and API handlers
- `components/`: dashboard, editor, sharing, and UI components
- `lib/`: auth, database, permissions, services, and validation
- `models/`: Mongoose models
- `tests/`: Vitest unit tests
