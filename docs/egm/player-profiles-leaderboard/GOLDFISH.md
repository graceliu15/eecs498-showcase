feature: player-profiles-leaderboard
design_doc_path: docs/designs/player-profiles-leaderboard.md
date_opened: 2026-11-28
human_review_gate: pending
rounds: [1, 2, 3, 4]
---

# GOLDFISH: player-profiles-leaderboard

Validation trace for `docs/designs/player-profiles-leaderboard.md`. Reviewer reports live in sibling files; reviewers were instructed not to read this directory.

<!-- human_review_gate is controlled by a human and remains pending until explicitly changed. -->

## Round 1: 2026-11-28

- **round:** 1
- **date:** 2026-11-28
- **agent_type:** A `context-free reviewer`, B `context-free technical critic`, C `context-free implementation-readiness reviewer`, spawned in parallel
- **prompts:** Exact prompts are recorded in `goldfish-prompts-r1.md`. Each began with the independent-context preamble from `assets/goldfish-reviewer-prompts.md`, named `docs/designs/player-profiles-leaderboard.md`, and was scoped to implementation-blocking issues per user instruction.
- **what was under review:** `docs/designs/player-profiles-leaderboard.md` as approved 2026-11-28.
- **reports:** `goldfish-A-comprehension.md`, `goldfish-B-critic.md`, `goldfish-C-readiness.md`
- **verdicts:** A: comprehended the design; flagged API/run concurrency, auth, timer, username, tie, repository sanitization, versioning, RLS, abuse, publication, and cleanup gaps. B: 11 critical findings. C: NOT-READY, 6 implementation questions.
- **convergence:** A and B independently identified the absent database routine contract, concurrency/idempotency, timing anchor, username error behavior, tie cutoff, and tracked answer-document sanitization. C independently identified the routine contract, timing, username, and tie ambiguities. A and B independently raised run authorization and puzzle-version mutation; B raised RLS privilege details, rate limits, publication enforcement, and stale-run cleanup.
- **contract note:** Reviewers received only the design document, referenced project files, and repository metadata. User explicitly requested implementation-blocking findings only; prompts scoped out minor issues. The orchestrator verified that legacy answer-bearing files are Git-tracked with `git ls-files`.
- **human_review_gate:** pending
- **readiness:** not-yet

### Round 1 disposition: 2026-11-28

- **Accepted and applied:** Added explicit run ownership via per-run capability tokens plus verified account identity; named the atomic database routines and their input/output contracts; specified run states, expiry, stale requests, idempotent retries, published-only starts, and rate limits. Added explicit least-privilege database access, immutable puzzle versions, username creation/update error behavior, public-repository index/history sanitization, and display-versus-ranked timer behavior. Preserved the existing clue/retry/uppercase play flow.
- **Not addressed in this pass:** Exact tie-at-rank-10 display interpretation, stale-run cleanup during long idle periods, and account-deletion response-loss recovery were not treated as implementation blockers under the user's requested scope.

## Round 2: 2026-11-28

- **round:** 2
- **date:** 2026-11-28
- **agent_type:** A `context-free reviewer`, B `context-free technical critic`, C `context-free implementation-readiness reviewer`, spawned in parallel
- **prompts:** Exact prompts are recorded in `goldfish-prompts-r2.md`. They use the independent-context preamble and user-requested implementation-blocker scope.
- **what was under review:** Updated design doc after the user-approved Round 1 blocker edits, dated 2026-11-28.
- **reports:** `goldfish-A-comprehension-r2.md`, `goldfish-B-critic-r2.md`, `goldfish-C-readiness-r2.md`
- **verdicts:** A: understood the design; flagged contradictory leaderboard grants, ranking details, retry semantics, and Auth/publication handling. B: 23 critical findings, including immutability enforcement, durable idempotency, retries after lost responses, account deletion, trusted IP, and remaining API details. C: READY (no unresolved blocking questions).
- **convergence:** A and B independently identified leaderboard-view contradiction and submission idempotency/retry gaps. B separately emphasized database-enforced puzzle immutability, Auth deletion/session behavior, rate-limit mechanics, and history sanitization. The user previously specified that puzzle validity is assumed and the catalog should not validate/review puzzle semantics, so B's request for semantic/catalog validation is not adopted.
- **contract note:** The doc was edited after A and C had submitted but while B was still reviewing, so reviewers may have seen different versions. Round 3 is not treated as a consistent snapshot and is followed by a fresh Round 4. User requested implementation-blocking findings only; prompts excluded minor issues.
- **human_review_gate:** pending
- **readiness:** not-yet

### Round 2 disposition: 2026-11-28

- **Accepted and applied:** Use Supabase-managed `cf-connecting-ip` only, HMAC IP identifiers with a server-only secret, fail closed for guest starts if the trusted IP is missing, and make database routines the sole rate-limit authority. Remove the public leaderboard database view and serve only a fixed safe field projection from a public Edge Function. Specify rank cutoff ties as all rows with ranks 1–10, sorted by username. Keep answer submission single-flight and require the original account to reauthenticate after a session change; another account cannot take over. Add an explicit Git history rewrite step before public visibility.
- **Not addressed as blockers:** Semantic puzzle/content validation (the creator supplies valid puzzles by explicit product decision), backup cadence, exact UI wording for routine errors, and stale-row housekeeping policy.

## Round 3: 2026-11-28

- **round:** 3
- **date:** 2026-11-28
- **agent_type:** A `context-free reviewer`, B `context-free technical critic`, C `context-free implementation-readiness reviewer`, spawned in parallel
- **prompts:** Identical to Round 2 and recorded in `goldfish-prompts-r2.md`, including the independent-context preamble, updated design doc path, and user's implementation-blocker-only scope.
- **what was under review:** Updated design doc after the user-approved Round 2 blocker edits, dated 2026-11-28.
- **reports:** `goldfish-A-comprehension-r3.md`, `goldfish-B-critic-r3.md`, `goldfish-C-readiness-r3.md`
- **verdicts:** A: comprehended the design and confirmed the intended architecture. B: identified implementation-blocking underspecification in structural puzzle completeness, canonical answer normalization and bounds, rate limits, trusted IP handling, deletion recovery, signup errors, leaderboard query/visibility, timing/retries, and answer-history sanitization. C: READY with no unresolved implementation-blocking questions.
- **convergence:** A and B independently flagged start-limit semantics, response-loss/reload behavior, auth-token handling, deletion consistency, and repository history sanitization. B additionally identified normalization/input bounds and trusted IP assumptions. The user’s decision to trust creator-supplied valid puzzles resolves the request for semantic/catalog validation; no such review gate was added.
- **contract note:** Reviewers received only the design document, referenced project files, and repository metadata. User requested implementation-blocking findings only; prompts excluded minor issues.
- **human_review_gate:** pending
- **readiness:** not-yet

### Round 3 disposition: 2026-11-28

- **Accepted and applied within the previously approved blocker areas:** Reconciled browser/database grants; made competition ranking and inclusive ties explicit; replaced one-key replay state with per-submission durable idempotency records; defined retry UI behavior, account-session recovery, and deletion timeout handling; specified one-statement leaderboard reads and no-cache behavior; enforced published puzzle immutability with serialized publication and step writes; specified bounded cleanup and fixed-window atomic rate counters; added the safe clue count required by the existing picker.
- **Not adopted:** Semantic/catalog content validation remains explicitly excluded because the user decided to trust valid creator-supplied puzzles.

- **Round 3 verdict correction:** A understood the design; B reported 23 implementation concerns; C returned READY. The convergence and dispositions above capture the concerns addressed in that pass. Round 3 was not a consistent snapshot because edits overlapped reviewer work; the fresh Round 4 supersedes it.

## Round 4: 2026-11-28

- **round:** 4
- **date:** 2026-11-28
- **agent_type:** A `context-free reviewer`, B `context-free technical critic`, C `context-free implementation-readiness reviewer`, spawned in parallel
- **prompts:** Same exact role prompts and independent-context preamble as Round 3, recorded in `goldfish-prompts-r2.md`; each reviewer receives the current `docs/designs/player-profiles-leaderboard.md` and implementation-blocker-only scope.
- **what was under review:** Design doc after the Round 3 blocker refinements, dated 2026-11-28.
- **reports:** `goldfish-A-comprehension-r4.md`, `goldfish-B-critic-r4.md`, `goldfish-C-readiness-r4.md`
- **verdicts:** A: comprehended the intended system and identified several blocker ambiguities. B: identified 12 blocker concerns; some were already covered by explicit product choices. C: NOT-READY with three concrete questions. The Round 4 reports preserve the blocker-focused findings.
- **convergence:** A/B converged on rate-limit semantics, start/retry recovery, auth-token handling, deletion recovery, and repository history sanitization. C’s exact-origin, empty-board, and idempotency-conflict questions were separately resolved in the design.
- **contract note:** Reviewers received the design doc and referenced files, not the Elephant conversation or prior Goldfish reports. The user required implementation-blocking issues only. After the reviews, the design was updated to resolve each blocker, including stable signup error handling. Per the user’s instruction this is the final Goldfish round and was not rerun against those final edits; the readiness judgment below is the orchestrator’s synthesis of the final text, not a claim that reviewers examined the post-review edits. Semantic puzzle validation remains excluded by product decision. The human review gate remains pending.
- **human_review_gate:** pending
- **readiness:** ready

### Round 4 disposition: 2026-11-28

- **Accepted and applied:** Specify the Pages and local URLs/origins; define empty leaderboard responses; map changed-payload idempotency reuse to `idempotency_conflict` / HTTP 409; make account/IP throttles reject if either bucket is exhausted and define `Retry-After`; specify trusted ingress IP handling; define canonical answer normalization, request/body limits, and shared idempotency hashing; make start idempotent and clarify authoritative start time; define completion response-loss behavior; distinguish absent from invalid auth tokens; make deletion timeout outcomes explicitly unconfirmed unless the verified Auth state establishes deletion; define signup trigger errors and email-confirmation UI; make the leaderboard projection/query and retired-version visibility explicit; and make the Git history sanitization process concrete.
- **Not adopted:** Structural completeness or clue-quality validation at publication. The user explicitly directed that creator-provided puzzles be assumed valid and that the catalog do no validation or review. The design retains only mechanical relational constraints and clue-count maintenance.
- **Deferred as non-blocking for this implementation:** Full profile pagination, cross-session instant leaderboard refresh, backup cadence, and additional cleanup scheduling. The existing design specifies bounded cleanup and safe defaults adequate for the first version.
- **Final-round note:** The user requested that this be the final Goldfish round. The blocker fixes were applied after the fresh Round 4 reports and no further reviewer round was run. `readiness: ready` means the final design text has an implementable contract to the orchestrator’s judgment; it does not mean the unreviewed final edits received a second fresh review. `human_review_gate` remains pending and is not changed by this ledger.
