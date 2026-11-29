# IMPLEMENT: player-profiles-leaderboard

feature: player-profiles-leaderboard
design_doc_path: docs/designs/player-profiles-leaderboard.md
goldfish_path: docs/egm/player-profiles-leaderboard/GOLDFISH.md
goldfish_round_used: 4
human_review_gate: passed
start_date: 2026-11-28
status: complete
end_date: 2026-11-28
next_step: /mean-review

Build order follows the design's Detailed Implementation list, re-sequenced to establish configuration and database/API contracts before frontend consumers: package/configuration, migration and Edge Functions, frontend client/types/data APIs, UI, then README and verification. `IMPLEMENT.md` itself is the required trace and is not a product-file deviation.

## Files touched

| path | change | status |
|---|---|---|
| `package.json` | Added the Supabase browser client dependency. | done |
| `package-lock.json` | Locked Supabase client and resolved dependencies. | done |
| `.gitignore` | Ignored local environment files and legacy answer-bearing design/review paths. | done |
| `.env.example` | Added placeholder Supabase public URL/key and app base URL. | done |
| `.github/workflows/deploy.yml` | Passed repository public variables to production builds and required them for deployment. | done |
| `supabase/config.toml` | Configured exact Auth redirects and manual JWT verification for public Edge Function routes. | done |
| `supabase/migrations/20261128000000_profiles_leaderboard_runs.sql` | Added profiles, private puzzles, immutable versions, server run/idempotency/rate-limit routines, RLS, and leaderboard query. | done |
| `supabase/functions/_shared/cors.ts` | Restricted browser CORS to the production Pages and local origins. | done |
| `supabase/functions/game/index.ts` | Implemented guest/ranked run start, answer verification, retries, rate limits, and abandon calls. | done |
| `supabase/functions/account-delete/index.ts` | Implemented verified, idempotent Auth account deletion with confirmation. | done |
| `supabase/functions/leaderboard/index.ts` | Implemented safe puzzle option and public leaderboard responses. | done |
| `src/supabase/client.ts` | Added configured singleton Supabase client and auth redirect base. | done |
| `src/types/puzzle.ts` | Replaced answer-bearing puzzle type with safe summary and run request/response types. | done |
| `src/types/profile.ts` | Added profile, best-time, and leaderboard response types. | done |
| `src/data/puzzles.json` | Removed bundled clue and answer catalog. | done |
| `src/data/puzzleCatalog.ts` | Loaded public puzzle summaries from Supabase. | done |
| `src/data/gameApi.ts` | Added typed start, submit, retry identity, and abandon calls. | done |
| `src/data/profileApi.ts` | Added own-profile/best-time reads, username updates, leaderboard calls, and account deletion. | done |
| `src/game/answer.ts` | Removed client answer matching while retaining uppercase input behavior. | done |
| `src/game/timer.ts` | Switched display timing to a monotonic browser clock. | done |
| `src/App.tsx` | Added auth session, profile, puzzle, leaderboard, and recovery navigation states. | done |
| `src/components/AccountMenu.tsx` | Added sign-in, create-account, profile, leaderboard, and sign-out navigation. | done |
| `src/components/AuthForm.tsx` | Added email/password signup, sign-in, confirmation, recovery, and password update flows. | done |
| `src/components/ProfilePage.tsx` | Added username editing, per-puzzle bests, sign-out, and account deletion. | done |
| `src/components/LeaderboardPage.tsx` | Added public per-puzzle rankings with retired versions and empty/error states. | done |
| `src/components/PuzzlePicker.tsx` | Switched to safe summaries and added per-puzzle personal-best and leaderboard links. | done |
| `src/components/PuzzlePlay.tsx` | Moved clue reveal and answer checks to the server; added durable-request retries and verified completion. | done |
| `src/styles.css` | Styled account/game screens while preserving the pastel blue/yellow palette. | done |
| `README.md` | Documented Supabase setup, puzzle entry, Pages variables, backups, and answer-history sanitization. | done |

## Drift

<!-- No drift recorded yet. -->

## Verification

- step: Type-check and build the static frontend.
- command: `npm run build`
- result: pass
- notes: TypeScript check and Vite production build passed. The available runtime was Node v20.19.2 while `.nvmrc` specifies Node 24; npm emitted an engine warning during dependency installation. Deno/Supabase CLI and a configured Supabase project were not available, so the migration and Edge Functions have not been deployed or runtime-validated. The build does not include those backend files.
