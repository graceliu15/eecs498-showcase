# Comprehension report

## 1. What the document is trying to accomplish

The design adds optional player accounts, personal best times, and public per-puzzle leaderboards to the existing word ladder game. Guests can still play, but only a run started while signed in can create or improve a personal record.

It also changes ranked play so the browser cannot supply the authoritative answer checks or score. Puzzle answers move out of the public frontend bundle and into Supabase. A Supabase Edge Function starts runs, checks answers in order, and records completion using database timestamps. Public rankings expose usernames and times, while account emails and answer data remain private.

## 2. How the system currently works

The current app is a static React/Vite site deployed to GitHub Pages. It has no backend, database, or account system. Its three puzzles, including every clue and answer, are bundled in `src/data/puzzles.json`. `src/data/puzzleCatalog.ts` imports that file and returns it through an asynchronous catalog interface.

The app’s `Puzzle` type includes the complete ordered answer sequence. `App.tsx` loads the catalog and holds the selected puzzle and run state in memory. `PuzzlePlay.tsx` reads each answer from the selected puzzle, checks it in the browser, and reveals the next clue after a correct answer. The check trims surrounding whitespace and ignores case, as implemented in `answer.ts`.

The timer is also browser-only: it starts when the puzzle view opens and uses `Date.now()` to calculate elapsed time. The timer implementation is in `timer.ts`. Times appear on the completion screen but are not saved. Returning to the picker or reloading discards the run.

The existing deployment workflow builds and publishes the static site; the current `README.md` says there is no runtime server or database. The current `package.json` has React dependencies but no Supabase client. The current `deploy.yml` does not pass Supabase configuration to the build. The current `.gitignore` does not ignore the legacy answer-bearing design and review files.

## 3. What changes the feature will introduce

- **Supabase backend and authentication:** The static frontend will use Supabase Auth for email/password registration, sign-in, confirmation, and password recovery. Each account gets a case-insensitively unique username. The browser receives only the Supabase URL and publishable key; backend secrets stay in Supabase.
- **Puzzle storage and access:** Public puzzle summaries and private ordered clue/answer steps will be stored in Supabase instead of the bundled JSON. The browser may read summaries but cannot query answer rows. Published puzzle versions are immutable; editing one means creating a new puzzle ID/version and a separate leaderboard. The initial and later hand-written puzzles are entered through the Supabase Dashboard, not a checked-in seed file.
- **Server-verified runs:** Opening a puzzle calls the `game` Edge Function to create a run. The function returns the start word, current clue, run ID, and a random capability token; the database stores only a hash of that token. Each answer is submitted to the function, which checks it against the active private step. Correct answers reveal at most the next clue; wrong answers leave the step active. Ranked run identity comes from a verified Supabase token, not a browser-supplied user ID. Guests use the same clue flow but do not earn records.
- **Timing and scoring:** The browser timer remains a display aid, starting immediately when the player opens the puzzle and using a monotonic clock. Database timestamps determine the saved duration, in integer milliseconds rounded down; network latency can make the displayed and saved times differ. A signed-in player’s best time is saved or replaced only by a faster verified solve. A first saved solve counts as “New Best.”
- **Run lifecycle and abuse controls:** Runs expire after 24 hours; returning to the list abandons them, and reloading does not resume them. The design specifies idempotency keys for submissions, per-user or guest-IP start limits, and per-run answer limits. IP addresses are hashed before storage.
- **Profiles and leaderboards:** A profile shows the player’s username and personal bests and permits a username change. Public rankings show the top ten per puzzle, with tied times sharing rank, and expose only username and time. Account deletion removes the profile, scores, and active runs through database cascades.
- **Frontend and deployment changes:** The design adds Supabase client, profile, and game API modules; auth, profile, account-menu, and leaderboard components; new types; and loading, error, and recovery states. It removes `src/data/puzzles.json`. The Pages workflow receives the Supabase URL and publishable key as repository variables and fails if they are missing. The README documents Supabase setup and puzzle entry.
- **Repository cleanup before publication:** The design calls for removing `docs/designs/word-ladder-game.md` and `docs/egm/word-ladder-game/` from the Git index while keeping local copies, checking publishable history for answer-bearing material, and retiring affected puzzles if answers were already public.

## Unclear or implementation-blocking details

The design specifies the database routines’ inputs and outcomes, but does not define their SQL bodies or a complete table/view column definition beyond the described fields. It also does not specify the exact GitHub Pages origin and local development origin values, Supabase project setup details, or the concrete Supabase Dashboard procedure for securely backing up private puzzle content. Those operational values and procedures would need to be settled during implementation.

The current deployment workflow builds pull requests as well as publishing pushes, while the design says to provide Supabase repository variables to the Vite build and fail if either is missing. It does not say whether pull-request builds must also receive those variables or how that requirement interacts with forks that cannot access repository variables.

The design says to remove the legacy files from the Git index and inspect commits that will be published. It does not give a specific history-inspection or cleanup procedure, nor does it state whether the current repository history has already been published. The current Git history contains the tracked answer-bearing files, so the history sanitation step needs to be made executable before public publication.
