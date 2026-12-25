# Data Safety & Update Guarantee Guide

Glow Planner separates **UI / layout code** from **user data** so redesigns, feature additions, and theme updates do not erase user history.

## Safeguards Built Into the App

1. **Additive-only cloud sync (`src/lib/sync.js`)**
   - Full-state sync only **upserts** records and **never deletes** cloud rows just because they are missing from a local snapshot.
   - This prevents cleared browser caches, older app versions, or offline devices from wiping a user's history.
   - Cloud rows are deleted **only** when the user explicitly confirms **Delete entry**, unchecks a self-care log, or runs **Delete account**.
2. **UI and database separation**
   - Changing layouts, CSS, animations, themes, or frontend frameworks only changes deployed static files—never your Supabase PostgreSQL tables.
3. **Safe offline upgrades (`src/lib/idb.js`)**
   - IndexedDB upgrades only add missing object stores; existing stores are never dropped or reset.
   - Guest backups keep using `GlowPlanner.v2` so older exported JSON files remain importable.
4. **Conflict preservation**
   - When both local and cloud edits diverge, conflict snapshots are kept in IndexedDB (`conflicts` store) and viewable under **Settings → Account → View conflicts**.
5. **Non-destructive database migration (`supabase/migrations/20261225_protect_user_history.sql`)**
   - Adds optional `deleted_at` columns for future Trash/Undo support and an RLS-protected `history_snapshots` table.
   - Also updates `delete_my_planner_data()` so users can still permanently delete all their records when they explicitly request account deletion.

## Golden Rules for Every Future App Update

- **Never** run `DROP TABLE`, `TRUNCATE`, or `DROP COLUMN` in production migrations.
- Always use **additive migrations**: add new nullable columns (with defaults) or new tables inside `supabase/migrations/`.
- Never rename `localStorage` keys or IndexedDB store names without writing a migration reader for the old key first.
- Keep `user_id` + Row Level Security (`auth.uid() = user_id`) enabled on every new table before deploying.
- Always test big updates against a staging Supabase project (or take a database backup first).

## Recommended Supabase Backups

- In Supabase Dashboard → **Database → Backups**:
  - **Free tier**: run periodic `pg_dump` or export backups before major schema changes.
  - **Pro tier**: enable daily automated backups and consider **Point-in-Time Recovery (PITR)** for minute-level recovery against accidental errors.
