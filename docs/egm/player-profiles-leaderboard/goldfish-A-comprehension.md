# Comprehension report: Player Profiles, Login, and Leaderboards

## 1. What the document is trying to accomplish

The feature adds optional player accounts and persistent, server-verified solve records to the existing word-ladder game.

Signed-out visitors can still browse puzzles and play. A run produces a personal record only if the player was signed in when the run started. For each account and puzzle, the system keeps the fastest verified solve. Players can view their personal bests, change a unique public username, and browse a public top-ten leaderboard for each puzzle. Leaderboard rows expose usernames and times, not email addresses or account IDs. Deleting an account is intended to remove its profile, saved times, and active runs.

The key security goal is to prevent players from inspecting answer keys or submitting fabricated answers and times. Puzzle answers move out of the public frontend bundle into Supabase. An Edge Function starts runs, checks answers one at a time, reveals each next clue, and records completion time on the server.

## 2. How the system currently works for this feature

The current app is a static React/Vite site deployed to GitHub Pages. It has no authentication, backend, or database; the README describes the site as having “no runtime server or database.”

The catalog is bundled in `src/data/puzzles.json`. It contains three puzzles, including every clue and answer. `src/data/puzzleCatalog.ts` imports that JSON and returns it asynchronously, but it does not fetch remote data. The existing `Puzzle` type includes the complete ordered clue-and-answer sequence.

`App.tsx` loads the catalog, shows loading/error/retry states, and switches between the puzzle picker and active play. The picker displays each puzzle’s title, start word, and clue count. `PuzzlePlay.tsx` checks answers in the browser using `answersMatch`, reveals the next clue locally, and computes elapsed time from the browser clock. The timer continues to represent elapsed wall-clock time when the tab is hidden. Completed runs are ephemeral: there are no accounts or saved records.

The GitHub Actions workflow builds and deploys the static site. It currently does not supply Supabase configuration. `.gitignore` ignores local environment files and generated output, but the legacy answer-bearing design and review documents are currently tracked files.

## 3. What changes the feature introduces

The browser will use Supabase Auth for email/password accounts and Supabase’s public client for authentication, public puzzle summaries, user-scoped profile and best-time reads, leaderboard reads, and Edge Function calls. The publishable key and project URL are frontend configuration; backend secrets are to remain in Supabase.

Puzzle data is split into public summaries and private ordered clue-and-answer steps. The browser will fetch published summaries for the picker but will not read answer steps. Puzzle content is to be entered manually in the Supabase Dashboard rather than committed as a seed file. The existing `src/data/puzzles.json` is deleted, and the browser puzzle types are replaced with summary, current-clue, and run request/response types.

The new Supabase schema is intended to include profiles, puzzles, private puzzle steps, temporary active runs, and one best-time row per user and puzzle. RLS should allow public summary and leaderboard reads, a signed-in user’s own profile and best-time reads, and username updates, while denying direct browser writes to private steps, runs, and scores. Public views should expose only the approved summary and leaderboard fields.

The `game` Edge Function will support start, submit, and abandon actions. It derives an optional user identity from a validated access token, verifies answers server-side, returns only the current or next clue, and records final duration using server/database time. Guest runs follow the same clue flow but do not save scores. Reloading leaves a run incomplete; returning to the puzzle list abandons it. An `account-delete` function will use server-side Auth administration to delete the signed-in account.

The frontend changes add authentication and recovery forms, account navigation, profile and leaderboard views, personal-best displays, and Supabase loading/error handling. Puzzle play changes from local answer checking to asynchronous server submissions. The deployment workflow will require the two public Supabase values at build time. The README will document Supabase setup, deployment, manual puzzle entry, and out-of-Git backups. The design also calls for excluding the legacy answer-bearing design and review artifacts from the public repository.

## Implementation-blocking ambiguities or gaps

- **The database/API contract is not fully specified.** The migration is asked to add “atomic database routines,” but the document does not define their names, arguments, return values, or exact transaction boundaries. Those details determine how the function safely advances steps and finalizes a run.

- **Run state and concurrency behavior need more precision.** The doc names `next step`, `run status`, expiry, and duplicate-submission prevention, but does not specify allowed statuses/transitions or how concurrent submissions for one run are serialized. It also does not say what happens when a request is retried after the server advanced the step but before the browser received the response.

- **Puzzle step semantics are unclear at the API boundary.** The document says a correct answer reveals the “next clue” and that the final correct answer completes the run, but does not define how the function knows whether the current answer is final, or what response shape represents completion versus an intermediate step.

- **Timing-anchor semantics are underspecified.** The browser timer is to use a “server timing anchor,” while final duration uses database timestamps. The design does not state the anchor’s representation or how it is related to the authoritative start timestamp, nor what the UI should display if the client clock differs from the server clock. The final score is described as server-computed, but the exact timestamp source and rounding rule for milliseconds are not fully defined.

- **Username creation and updates lack behavior for edge cases.** The schema says a trigger creates a profile from the submitted username and enforces case-insensitive uniqueness, but the document does not specify how the username is passed through Supabase Auth metadata, what happens when it is missing or invalid, or how the UI reports a uniqueness collision. It also does not state whether changing username should update an existing leaderboard projection immediately beyond the expectation that future reads use the new name.

- **Account deletion failure and session handling are only broadly described.** The function should return clear success/failure, and the UI should clear local session state after deletion, but the recovery behavior after a partial failure is unspecified. For example, the document does not state what happens if Auth deletion succeeds but the client does not receive the response.

- **Public leaderboard ranking rules need an exact interpretation.** The doc says top ten per puzzle and tied times share a rank, but it does not say whether “top ten” means ten rows or ranks 1–10, which can produce more than ten rows with ties. It also does not define deterministic ordering among equal times.

- **Puzzle publication and manual entry are not operationally detailed.** The schema includes publication state and ordered steps, but the document does not define allowed publication states, how display order is assigned, or the exact row/field procedure for entering puzzles. It also leaves the format and recovery procedure for the separate puzzle backup unspecified.

- **The repository exclusion instructions need a concrete mechanism.** The plan says to ignore legacy files while retaining them locally and omitting them from the public repository. `.gitignore` does not stop already tracked files from appearing in a repository. The doc says this checkout has no Git history, but it does not describe the actual initial-public-repository procedure needed to ensure the tracked files are absent from the published source.

- **Deployment configuration has a URL dependency that is not resolved.** The workflow needs a configured GitHub Pages origin for CORS and Auth redirects, but the document does not define how that value is supplied or how preview/local origins are distinguished. The CORS plan allows “the configured GitHub Pages origin and the local development origin,” without naming exact configuration fields or behavior for pull-request previews.
