# Daynoura

*Light for your daily rhythm.*

An offline-first personal planner with animated canvas scenes, habits, water tracking, sleep tracking, journal, tasks, goals, dreams, library, meals, workouts, self-care, breathing exercise, themes, backup/restore — upgraded to support **multi-user Supabase authentication, PostgreSQL Row Level Security (RLS), idempotent `GlowPlanner.v2` migration, and IndexedDB offline sync**.

## Quick start (Local)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app works immediately in **offline / local mode** even before configuring Supabase.

## Configure Supabase (optional cloud accounts & sync)

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Fill in your **public** project values inside `.env`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   ```
   > **Security rule:** NEVER put a `service_role` or `sb_secret_` key in `.env`, frontend code, or GitHub.
4. Open Supabase → **SQL Editor** and execute `supabase/schema.sql`.
5. Run `supabase/rls-tests.sql` in the SQL Editor and confirm all 6 tests log `PASS`.
6. (Optional for complete `auth.users` deletion) Deploy the server-side Edge Function:
   ```bash
   supabase functions deploy delete-account
   ```
   Set `ALLOWED_ORIGIN` to your production HTTPS origin in Supabase Edge Function secrets.
7. In Supabase → **Authentication → URL Configuration**, set your Site URL and Redirect URLs to your HTTPS deployment URL (and `http://localhost:3000` for development).

## Project Structure

- `index.html` — Vite app entry point (legacy standalone file preserved as `Glow-Planner.html`)
- `src/styles/glow.css` — preserved Daynoura styles, themes, responsive rules, and auth/landing screens
- `src/main.js` — preserved planner UI, 5 animated canvas scenes, widgets, and auth/sync orchestration
- `src/lib/supabase.js` — Supabase client (`VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`, PKCE auth)
- `src/lib/auth.js` — signup, email verification, login, logout, password reset, re-auth, export, delete
- `src/lib/idb.js` — IndexedDB offline storage (`state`, `syncQueue`, `conflicts`, `meta`)
- `src/lib/sync.js` — offline sync queue with exponential backoff and status updates
- `src/lib/migration.js` — deterministic, idempotent `GlowPlanner.v2` ↔ Supabase mappers
- `src/lib/security.js` — escaping, input validation, generic auth errors, URL cleanup
- `supabase/schema.sql` — tables, indexes, triggers, private storage bucket, and RLS policies
- `supabase/rls-tests.sql` — transactional multi-user and anon RLS isolation tests
- `supabase/functions/delete-account/index.ts` — server-side account deletion function template
- `public/sw.js` — static-shell service worker for offline production use
- `tests/smoke.test.mjs` — automated tests for XSS, validation, migration idempotency, conflicts, and secret scan
- `SECURITY_TEST_CHECKLIST.md` — full 18-point security & release checklist

## Offline & Conflict Strategy

1. Every edit saves immediately to **IndexedDB** (`glow-planner-offline`). Guest mode also mirrors to `GlowPlanner.v2` in `localStorage`.
2. When signed in, changes enqueue in `syncQueue` and push to Supabase automatically when online.
3. Failed pushes retry with exponential backoff (2s → 4s → 8s → 16s → 30s).
4. **Conflict strategy:** initial **last-write-wins** using `updated_at` timestamps. When both local and cloud snapshots diverged, Daynoura saves a conflict snapshot inside IndexedDB (`conflicts` store) viewable under **Settings → Account → View conflicts** so edits are never silently discarded.

## Scripts

- `npm run dev` — start Vite dev server on port 3000
- `npm run build` — build production bundle to `dist/`
- `npm run preview` — preview built `dist/` bundle locally on port 3000
- `npm start` — run production Express server serving `dist/` with security headers
- `npm test` — run automated security, migration, and conflict tests
- `npm run build:legacy` — run the original `build.cjs` single-file HTML build

## Deployment

### GitHub Pages
1. Build with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set as GitHub Actions secrets/vars (`base: './'` is already configured in `vite.config.js`).
2. Publish the `dist/` directory to GitHub Pages (HTTPS enforced automatically).
3. Add your GitHub Pages URL to Supabase **Authentication → URL Configuration → Redirect URLs**.

### Cloudflare Pages
1. Connect the repository to Cloudflare Pages.
2. Build command: `npm run build` · Output directory: `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Settings → Environment variables**.
4. Add your `https://*.pages.dev` (or custom domain) URL to Supabase Redirect URLs.

### Vercel
1. Import the repository in Vercel (framework preset: **Vite**).
2. Build command: `npm run build` · Output directory: `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Project Settings → Environment Variables**.
4. Add your production HTTPS URL to Supabase Redirect URLs.

> **Important:** After deploying, run the full checklist in `SECURITY_TEST_CHECKLIST.md` (especially `supabase/rls-tests.sql` and real signup/reset/export/delete tests) before inviting users.
