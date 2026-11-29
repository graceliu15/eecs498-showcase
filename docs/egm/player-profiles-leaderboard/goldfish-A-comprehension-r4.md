# Comprehension report — Round 4

## 1. What the document is trying to accomplish

The design adds optional accounts, per-puzzle best times, and public per-puzzle leaderboards to the existing word ladder game. Guests can play, but only runs started while signed in can earn saved records. Leaderboards expose usernames and times without private account data. Deleting an account removes its profile and results.

The main integrity goal is to keep answers out of the browser and make ranked timing server-authoritative. Supabase stores the private clue/answer sequence and verifies each step; the database measures ranked duration and saves the user's best time.

## 2. How the system currently works

The referenced React/Vite app is a static single-page game. It loads a JSON catalog containing clue-and-answer sequences; the browser checks answers and displays a locally measured completion time. It has no account, persistence, backend game API, or leaderboard.

## 3. What changes

The frontend remains hosted on GitHub Pages. Supabase Auth supplies email/password accounts and unique usernames; Postgres stores public puzzle summaries, private answers, temporary run state, replay records, rate limits, profiles, and per-user bests. Three Edge Function actions handle game runs, safe leaderboard reads, and account deletion. Database routines serialize answer checks and best-time writes. The app adds sign-in, profile, leaderboard, personal-best, and server-backed play flows. Puzzle content is entered in Supabase and kept out of Git.

## Implementation-blocking gaps found

- Combined account/IP start-limit behavior and `Retry-After` were not defined.
- The design did not specify durable start idempotency or the recovery contract after a completion response was lost and the page reloaded.
- It did not clearly distinguish an absent Authorization header from a supplied invalid/expired token, or fully define same-account reauthentication during a run.
- Account deletion described Auth deletion and database cascades as if they shared a transaction and treated invalid/missing session evidence as deletion confirmation; those operations and timeout states needed a safe contract.
- The answer normalization, request/answer bounds, and canonical idempotency hash were underspecified.
- Git history sanitization lacked a concrete verification boundary.

These gaps were addressed in the final design text. Structural/semantic puzzle review was not adopted: the product decision is that the creator supplies valid puzzle content and the catalog does no semantic review; the schema maintains the safe clue count and basic relational constraints.
