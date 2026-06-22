---
name: Clerk Auth Setup
description: Replit-managed Clerk auth is set up in this project; dev keys, proxy, and per-user scoping details.
---

## Setup status
- Clerk provisioned via `setupClerkWhitelabelAuth()` — app ID: app_3FUhvtlnP55yPcsTQy2cHza7ijM
- All three secrets auto-set: CLERK_SECRET_KEY, CLERK_PUBLISHABLE_KEY, VITE_CLERK_PUBLISHABLE_KEY
- PostgreSQL database provisioned (DATABASE_URL + PG* vars set), but alerts still use MemStorage with userId scoping

## Per-user data scoping
- `POST /api/alerts` and `GET /api/alerts` require auth (requireAuth middleware using getAuth from @clerk/express)
- `POST /api/alerts` stamps `userId` from Clerk session onto every alert
- `GET /api/alerts` filters by `userId` — each user sees only their own alerts
- `PATCH /alerts/:id/status` is unauthenticated (EOC dashboard needs this without login)

**Why:** User asked for per-user history; in-memory scoping is sufficient for now; PostgreSQL migration would be needed for persistence across restarts.

## Dev behavior
- "Clerk has been loaded with development keys" console warning is expected — not a bug
- "Development mode" banner appears on sign-in page in dev — expected, disappears in production
- The `@layer theme, base, clerk, components, utilities` must be before `@import "tailwindcss"` in index.css
- `tailwindcss({ optimize: false })` required in vite.config.ts for Tailwind v4 + Clerk themes

## Routes
- `/sign-in/*?` and `/sign-up/*?` — Clerk SignIn/SignUp components with routing="path"
- All protected pages (emergency, responder, dashboard, history) redirect to /sign-in when signed out
- Home page (`/`) shows landing to signed-out, redirects to /emergency for signed-in users
