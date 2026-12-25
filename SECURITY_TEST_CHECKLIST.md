# Glow Planner — Security & Verification Checklist

> **Honest status note:** Local unit/build checks ran inside this workspace. Items requiring a live Supabase project (`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`) **must be run against your own Supabase project** before claiming the deployment is production-secure.

| # | Test | Verification Method | Status |
|---|---|---|---|
| 1 | User A cannot read User B's habits | Run `supabase/rls-tests.sql` (TEST 1) in Supabase SQL Editor | User confirmed RLS tests run after patch |
| 2 | User A cannot update User B's journal | Run `supabase/rls-tests.sql` (TEST 2) in Supabase SQL Editor | User confirmed RLS tests run after patch |
| 3 | Unauthenticated users cannot access private rows | Live HTTP probe across all 15 tables returned `0` rows + anon `INSERT /habits` blocked (`HTTP 400`) | Passed live |
| 4 | Signup works | Configure `.env`, enable Email auth in Supabase, sign up on `/Signup` | Ready for live browser test |
| 5 | Email verification flow works | Confirm Supabase "Confirm email" setting, open emailed link, log in | Ready for live browser test |
| 6 | Login works | Sign in via Email/Password with verified account | Ready for live browser test |
| 7 | Logout clears the protected screen | Click Log out, confirm state clears and redirects to Landing | Ready for live browser test |
| 8 | Password reset works | Click Forgot password, follow email link, confirm new password screen | Ready for live browser test |
| 9 | Local data import works | Populate guest `GlowPlanner.v2`, log in, click Import into account | Implemented + mapper unit-tested |
| 10 | Running import twice does not duplicate records | Automated test in `tests/smoke.test.mjs` + DB unique `(user_id, client_id)` constraints | Passed locally |
| 11 | Offline changes are saved locally | IndexedDB `glow-planner-offline` state + queue | Implemented |
| 12 | Offline changes sync after reconnecting | `online` listener triggers `flushSyncQueue` with backoff | Ready for live browser test |
| 13 | XSS strings are safely rendered | `tests/smoke.test.mjs` + `esc()` / `safeId()` / `validatePlannerData()` across UI | Passed locally |
| 14 | Account export contains only current user's data | `exportAccountData()` queries scoped by `user_id` + RLS | Ready for live browser test |
| 15 | Account deletion removes user's planner data | `delete_my_planner_data()` RPC (TEST 6 in `rls-tests.sql`) + `delete-account` Edge Function | RPC live + Edge Function optional |
| 16 | No `service_role` key exists in frontend repository | Automated scan in `tests/smoke.test.mjs` | Passed locally |
| 17 | `npm run build` works | Vite production build compiles cleanly to `dist/` | Verified |
| 18 | Production build works offline after loading once | `public/sw.js` static shell cache registered in production HTTPS/localhost builds | Implemented |

## Manual Multi-User RLS Verification

1. Open your Supabase project → **SQL Editor**.
2. Paste and run `supabase/schema.sql`.
3. Paste and run `supabase/rls-tests.sql`.
4. Confirm every `NOTICE` prints `PASS TEST 1` through `PASS TEST 6` (the script ends with `ROLLBACK` so no test data remains).
5. In **Authentication → URL Configuration**, add your production HTTPS URL and local `http://localhost:3000` redirect URL.
