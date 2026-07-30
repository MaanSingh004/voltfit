# VoltFit

VoltFit is a Next.js fitness tracker with a public landing page, custom auth, onboarding, dashboard, workout logging, nutrition tracking, weight check-ins, analytics, and a rule-based AI coach.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL

No external API keys are required for development. VoltFit uses PostgreSQL through the `DATABASE_URL` environment variable.

## Local Setup

Create `.env.local` in the project root:

```bash
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/voltfit
```

Initialize the PostgreSQL tables:

```bash
npm install
npm run db:init
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

| Variable | Required | Example |
| --- | --- | --- |
| `DATABASE_URL` | Yes | `postgresql://postgres:<password>@localhost:5432/voltfit` |

For Neon, use the pooled PostgreSQL connection string from the Neon dashboard. It usually looks like:

```bash
DATABASE_URL=postgresql://<user>:<password>@<host>/<database>?sslmode=require
```

## Useful Scripts

```bash
npm run db:init
npm run lint
npm run build
npm run start
```

## Auth And Security Notes

- New passwords are hashed with Node `crypto.scrypt` using a per-password random salt.
- Existing legacy SHA-256 password hashes can still log in.
- After a successful legacy login, the stored password hash is upgraded to the new scrypt format automatically.
- Session cookies are `httpOnly`, `sameSite=lax`, and marked `secure` when `NODE_ENV=production`.

## Deploying To Vercel With Neon PostgreSQL

1. Create a Neon PostgreSQL project and database.
2. Copy the pooled Neon connection string from the Neon dashboard.
3. In Vercel, open Project Settings -> Environment Variables.
4. Add `DATABASE_URL` using the Neon connection string.
5. Deploy the project from GitHub.
6. Initialize the production tables once from your local terminal by temporarily using the Neon `DATABASE_URL`, then run:

```bash
npm run db:init
```

7. Redeploy on Vercel after changing environment variables.

Notes:

- Keep `.env.local` private. It is ignored by git.
- Use `.env.example` only for placeholder values.
- Neon requires SSL for hosted connections. VoltFit enables SSL automatically for non-local PostgreSQL hosts and respects `sslmode=disable` for local development.
- Vercel automatically sets `NODE_ENV=production`, so session cookies are marked secure in production.
- Run `npm run lint` and `npm run build` before shipping.
