# Comprehension report

## 1. What the document is trying to accomplish

The design adds optional accounts, personal bests, and public per-puzzle leaderboards to the existing word ladder game. Guests can still play, but only runs started while signed in can produce a saved record. Public rankings expose usernames and times, not email addresses or account IDs.

Its central technical goal is to make ranked results harder to forge. The current app ships every answer to the browser and checks answers locally. The proposed app moves puzzle answers and run verification into Supabase: the server starts runs, checks one answer at a time, measures completion from database timestamps, and saves a player’s fastest verified time for each puzzle version.

## 2. How the system currently works for this feature

The app is a static React/Vite site deployed to GitHub Pages. It has no authentication, database, or server runtime. `App.tsx` loads the puzzle catalog, selects a puzzle, and shows the picker or play screen.

The catalog is a bundled JSON file. Each puzzle has an ID, title, start word, and ordered clue-and-answer steps. The browser receives the entire sequence, and `PuzzlePlay.tsx` checks answers with `answersMatch` in `src/game/answer.ts`. The timer uses `Date.now()` in the browser and displays elapsed time; completion shows that client-measured time. No results are persisted.

The GitHub Actions workflow builds and deploys the static site without Supabase configuration. The README says puzzle authors edit the JSON file, and explicitly notes that answers are public to browsers.

## 3. What changes the feature will introduce

The design keeps GitHub Pages for the frontend and adds Supabase Auth, database tables, and Edge Functions:

- Supabase Auth handles email/password registration, sign-in, confirmation, and password recovery. A profile table holds a unique case-insensitive username. The design specifies 3–20 ASCII letters, digits, or underscores.
- The database stores public puzzle summaries separately from private clue-and-answer steps. Published puzzle versions are immutable; an edit creates a new puzzle ID and a separate leaderboard. The initial and later hand-written puzzles are entered through the Supabase Dashboard, not a checked-in seed file.
- A `game` Edge Function starts, submits, and abandons runs. It derives signed-in identity from a verified token, gives each run a random capability token, and returns only the current clue. Database routines check answers, advance runs atomically, enforce expiry and rate limits, and measure ranked durations. The browser keeps the run token in memory and cannot resume a run after reload.
- A player has one best-time row per puzzle. Faster verified solves replace it; equal or slower solves leave it unchanged. Guest solves are not saved.
- A public `leaderboard` Edge Function returns usernames, times, puzzle IDs, and ranks. An `account-delete` function deletes the Auth account, relying on cascades to remove its profile, scores, and active runs.
- The frontend gains account, profile, and leaderboard screens; async Supabase catalog loading; personal-best display; server-backed clue progression; and loading, retry, and error states. Supabase’s public URL and publishable key go into local configuration and GitHub Actions repository variables. Backend secrets stay in Supabase.
- The bundled answer file is removed. Puzzle content is entered in the Supabase Dashboard and backed up outside Git. The design also calls for removing already-tracked answer-bearing design/review files from the public repository’s Git history, and replacing puzzles if their answers have already been exposed publicly.

## Implementation-blocking ambiguities and inconsistencies

- The migration description first says browser roles can read “public summary and leaderboard views,” then says there is **no public leaderboard view** and that the Edge Function is the only public leaderboard projection. The intended access grants should be reconciled.
- “Top ten,” “include all entries tied at rank 10,” “sort equal times by username,” and “equal times share a rank” do not fully specify the ranking calculation. The implementation needs to know whether ranks use competition ranking (for example, 1, 1, 3) and whether the cutoff is rank ≤10 or ten rows plus ties.
- The run API’s exact HTTP request and response shapes, error status mapping beyond rate limiting, and retry behavior for ambiguous network failures are not fully defined. In particular, “retry … until it resolves” does not specify a stopping condition or how the UI handles a permanently unreachable function.
- The design says an Auth insert trigger creates a profile from submitted username metadata and that invalid or duplicate usernames fail signup. It does not explain how this interacts with email confirmation when Auth user creation succeeds but confirmation is pending, or how the user retries if the account record exists but profile creation failed.
- The design mentions password-recovery redirects and reset completion, but does not specify the URL state or routing behavior for confirmation and recovery links on the single-page GitHub Pages app.
- The schema says published puzzles and steps cannot be edited or deleted, while account deletion cascades scores and active runs. It does not clarify whether puzzle foreign keys restrict puzzle deletion, or whether unpublished puzzle rows can be deleted.
- The database design specifies storing only the most recent idempotency key and response. The UI is told not to allow a later attempt to overwrite that response, but the behavior after a request is definitively answered and a subsequent request begins is not fully spelled out. The database’s single-key storage and replay guarantees should be defined together.
- The design refers to “the existing retry flow,” but the referenced current `PuzzlePlay.tsx` has no retry mechanism beyond submitting another answer after a wrong answer. This should be interpreted as retrying guesses or revised to name the intended flow.
