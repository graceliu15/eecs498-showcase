# ELEPHANT: player-profiles-leaderboard

feature: player-profiles-leaderboard
design_doc_path: docs/designs/player-profiles-leaderboard.md
date_opened: 2026-11-28
current_step: 7
last_update: 2026-11-28
human_review_gate: pending
next_step: human review gate in docs/egm/player-profiles-leaderboard/GOLDFISH.md; then /egm-implement docs/designs/player-profiles-leaderboard.md

<!--
Keep each header field on its own line; a reflowed header that runs the
fields together is hard to parse. Update current_step and last_update
whenever a step finishes. human_review_gate here is a record copy: the gate
itself is the human_review_gate field in GOLDFISH.md's header, and only a
person changes either one (pending, passed, or skipped-solo).
-->

## Context loaded

- `AGENTS.md`: this project uses the Elephant/Goldfish/implementation process; the student makes major product decisions, and feature implementation is done with the student.
- `CLAUDE.md`: no design document path override is configured.
- `docs/designs/word-ladder-game.md`: the current game is static, has no accounts or persisted results, and calls for server-checked answers and server-managed or verified timing for competitive scores.
- `docs/egm/word-ladder-game/ELEPHANT.md`: original product decisions include sequential clues, one authored answer per clue, retries, elapsed timing, player-selected puzzles, and deferred profiles/leaderboards.
- `docs/egm/word-ladder-game/IMPLEMENT.md`: current implementation completed and build passed; next EGM action is mean-review.
- `README.md`: the app is a React/Vite static site on GitHub Pages with a JSON puzzle catalog; answers are visible in the browser and current solve times are not saved.
- `package.json`: React 19, TypeScript, and Vite run as a static client app on Node 24; there is no backend dependency yet.
- `src/App.tsx` and `src/components/PuzzlePlay.tsx`: current navigation and active run state are in memory; answers are checked in the browser and completion time is displayed locally.
- `src/data/puzzleCatalog.ts` and `src/data/puzzles.json`: puzzles and answer keys are bundled in a JSON catalog.

## Interview decisions

- 2026-11-28: Leaderboards rank each player's best time per puzzle rather than combining results across different puzzles.
- 2026-11-28: Show a signed-in user's personal best time for each puzzle in the UI and label a completed run “New Best” when it is faster than their stored best.
- 2026-11-28: Sign-in is optional; guests should be able to play.
- 2026-11-28: Leaderboard results should come from server-verified runs; the game must not trust client-submitted answers or elapsed times for ranked scores.
- 2026-11-28: A run is eligible for a personal record or leaderboard only if the player is signed in before starting it; a completed guest run cannot be claimed later.
- 2026-11-28: Leaderboards are public to guests and signed-in users; display only public names and times, never account email or other private account details.
- 2026-11-28: Each account has a unique public username so leaderboard rows can be distinguished.
- 2026-11-28: Use email-and-password sign-in through Supabase Auth for the first version.
- 2026-11-28: Deleting an account also deletes its profile and per-puzzle best-time records from the public leaderboards.
- 2026-11-28: Show the top ten entries per puzzle; equal best times share a rank.
- 2026-11-28: Use only a user's best time per puzzle rather than retaining a public or private history of every attempt; incomplete run state is temporary server-side state needed for verification.
- 2026-11-28: Use email/password instead of magic links or social sign-in for the first release; keep additional identity providers deferred.
- 2026-11-28: Users can change their unique public username from the profile view; leaderboard rows use the current username.
- 2026-11-28: Keep all clue-and-answer content only in the Supabase database, not in the Git repository. Enter the initial and future hand-written puzzles through Supabase Dashboard administration until an in-app create mode exists; puzzle content must be backed up separately from Git.
- 2026-11-28: The GitHub repository will be public, so exclude the existing answer-bearing `docs/designs/word-ladder-game.md` and `docs/egm/word-ladder-game/` artifacts from the initial public source repository while retaining them locally. Remove `src/data/puzzles.json` from the deployed app; this checkout has no Git history to sanitize.

## Section status

- Section 1 (Problem): approved 2026-11-28. Optional accounts save per-puzzle bests; guest play remains, public rankings show usernames and times only, and account deletion removes scores. Ranked results must be verified.
- Section 2 (Technical Plan): approved 2026-11-28. Keep GitHub Pages for the React UI; Supabase Auth, Postgres, and Edge Functions manage accounts, private answer checking, server timing, profiles, and per-puzzle best records. Guests may play without saved scores; a run must begin signed in to count. All clue-and-answer data is entered and stored in Supabase, never checked into the repository; answer-bearing historic artifacts stay local-only for the public source repository.
- Section 3 (Alternatives): approved 2026-11-28. Rejected untrusted browser scoring, login-gated guest play, claimable guest runs, combined cross-puzzle ranks, public email/full profiles, retaining every attempt, direct client score writes, separate server hosting, extra sign-in providers, and answer-bearing repository seeds or docs.
- Section 4 (Detailed Implementation): approved 2026-11-28. Enumerates the frontend, Supabase schema and Edge Functions, configuration, deployment, and documentation changes. Puzzle content is manually entered in Supabase and kept out of Git; legacy answer-bearing artifacts are ignored for the initial public repository.

## Pre-handoff check

- Problem is four sentences and identifies players as affected.
- Every Technical Plan component maps to files in Detailed Implementation.
- Detailed Implementation enumerates each changed or new file without catch-all language.
- Each alternative includes a reason for rejection or deferral.
- No code is included in the design document.
- Design document path and basename match the feature slug: `docs/designs/player-profiles-leaderboard.md`.
- Human review gate remains `pending` for Goldfish; this ledger does not set the gate.
