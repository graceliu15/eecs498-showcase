# Word Ladder

A wordplay ladder game with optional player accounts, verified per-puzzle best times, and public leaderboards. The React/Vite frontend is a static GitHub Pages site. Supabase Auth, Postgres, and Edge Functions provide the backend; puzzle answers are stored only in Supabase.

## Run locally

Use Node 24 (the required major version is recorded in `.nvmrc`) and install dependencies:

```sh
npm ci
cp .env.example .env.local
```

Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_APP_BASE_URL` in `.env.local`, then run:

```sh
npm run dev
```

To type-check and build the static site:

```sh
npm run build
npm run preview
```

Vite writes production files to `dist/`. Never put a Supabase service-role/secret key or the rate-limit HMAC secret in a `VITE_` variable, `.env.local`, the frontend, or Git.

## Create and configure Supabase

1. Create a Supabase project and copy its Project URL and publishable key into local `.env.local`. Set local `VITE_APP_BASE_URL=http://localhost:5173/`.
2. Install the Supabase CLI, authenticate it, and link the project. Apply both SQL files in `supabase/migrations/` with `supabase db push` (or run them in order in the SQL Editor). The migrations create the profile, puzzle, private answer, active run, replay, best-time, rate-limit, and admin puzzle-management schema. They contain no puzzle clues or answers.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to `https://graceliu15.github.io/eecs498-showcase/` and add exactly these redirect URLs: `https://graceliu15.github.io/eecs498-showcase/` and `http://localhost:5173/`. Configure email confirmation and password recovery templates to use the Supabase action link and return to the configured application URL.
4. Deploy the four functions from the repository root:

   ```sh
   supabase functions deploy game --no-verify-jwt
   supabase functions deploy leaderboard --no-verify-jwt
   supabase functions deploy account-delete
   supabase functions deploy puzzle-admin --no-verify-jwt
   ```

   The `game` and `leaderboard` functions validate Auth tokens themselves because game starts may be guests; the account-delete gateway requires a valid JWT and verifies its signature and expiry. Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Set a separate random `RATE_LIMIT_HMAC_SECRET` with `supabase secrets set RATE_LIMIT_HMAC_SECRET=<random-secret>`. Keep that value server-side. The game function expects direct requests through Supabase's function gateway so it can use the gateway-supplied `cf-connecting-ip` field. The local function origin is `http://localhost:5173`; production CORS allows only `https://graceliu15.github.io`.
5. Add these **repository variables** in GitHub **Settings → Secrets and variables → Actions → Variables** (they are public frontend configuration, not secrets):

   - `VITE_SUPABASE_URL`: Supabase Project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable key
   - `VITE_APP_BASE_URL`: `https://graceliu15.github.io/eecs498-showcase/`

   The Pages deployment workflow requires these values for `main` deployments. Pull request builds can run without them. Never add the service-role key or HMAC secret to GitHub Pages variables or workflow build environment.

## Add and manage hand-written puzzles

Puzzle clues and answer keys live only in the Supabase database. Add new puzzles in the Supabase Dashboard **Table Editor**:

1. Add a `puzzles` row with a new UUID `series_id`, `version = 1`, title, uppercase start word, display order, and `state = draft`. Leave `step_count` at its default; the database maintains it from the step rows.
2. Add one `puzzle_steps` row for each clue/answer pair, using the puzzle UUID and consecutive one-based `step_index` values. Enter the authored answer in uppercase. The catalog assumes creator content is valid and does not review clue quality.
3. After entering the complete puzzle, change its state to `published`.

To manage published puzzles in the app, set your Supabase account's protected `app_metadata.role` to `puzzle_admin`. In the SQL Editor, replace the placeholder with your Auth user UUID and run:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"puzzle_admin"}'::jsonb
where id = 'YOUR_AUTH_USER_UUID';
```

Then sign out and sign back in. Your account will show **Manage puzzles**. Editing creates and publishes a new version under the same `series_id`, retires the previous version, and preserves its runs and leaderboard. **Remove** retires the selected version from the puzzle list while keeping its leaderboard visible. Only the server-side `puzzle-admin` function can read answer keys or change published puzzles; it checks the protected `app_metadata` role for every request.

Back up puzzle content as a private, encrypted JSON export outside the repository. Export after puzzle edits and verify restoration in a non-public Supabase project. Do not create a checked-in answer seed, commit answers in SQL, or expose a service-role key.

## Publish on GitHub Pages

Push this repository to GitHub with `main` as its publishing branch. In **Settings → Pages**, choose **GitHub Actions** as the source. The workflow builds pull requests without deploying them and publishes pushes to `main` or manual runs on `main`.

The current project site URL is:

```text
https://graceliu15.github.io/eecs498-showcase/
```

This repository contains legacy answer-bearing puzzle and review files in its Git history. `.gitignore` cannot remove already tracked files or past commits. Before making the source repository public, preserve private copies and rewrite every branch/tag history intended for publication, for example:

```sh
git-filter-repo --path src/data/puzzles.json --path docs/designs/word-ladder-game.md --path docs/egm/word-ladder-game/ --invert-paths
```

Before pushing rewritten refs, confirm `git log --all --full-history -- <those paths>` returns no commits and inspect all reachable commits for complete original clue/answer pairs outside those paths. If any remain, remove their containing paths from history and scan again. Keep the desired local copies from the private backup. Do not publish the current history as-is. Rewriting history does not make answers secret if that history was previously public; retire those puzzle versions and replace them.
