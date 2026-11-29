# Critic report — Round 4

Reviewer scope was implementation blockers only, per user instruction. The full role prompt is in `goldfish-prompts-r2.md`.

## Blocking findings

1. **Structural puzzle completeness:** drafts could otherwise publish incomplete sequences or mismatched clue counts. The user has explicitly chosen to trust creator-supplied valid puzzles and not perform catalog semantic validation. The design now states that policy and maintains the safe count mechanically; it retains positive unique step indexes but does not introduce a content-review gate.
2. **Answer normalization and input bounds:** normalization needed one precise rule shared by answer comparison and idempotency hashing, with server-side limits. The design now specifies trim plus ECMAScript Unicode uppercase, preserved internal spaces/punctuation, blank rejection, 256 Unicode code points, and an 8 KiB request cap.
3. **Leaderboard tie ordering:** case/collation behavior was ambiguous. The design now fixes lowercase username ordering with `COLLATE "C"` after competition rank.
4. **Rate-limit semantics:** combined account/IP behavior and retry timing were ambiguous. The design now rejects when either fixed UTC bucket is exhausted and returns the greater wait until reset; submission replays do not consume another counter.
5. **Trusted IP source:** the guest IP limiter needed an explicit deployment trust boundary. The design now relies on direct Supabase Function gateway ingress, parses exactly one managed `cf-connecting-ip`, ignores client forwarding headers, fails closed for guest start when absent/invalid, and specifies local development behavior.
6. **Deletion recovery:** an invalid session alone cannot prove deletion. The design now verifies JWT signature/expiry/subject, checks Auth state, treats missing verified subjects idempotently, and leaves uncertain timeouts unconfirmed with retry.
7. **Signup/profile creation failures:** trigger errors and email confirmation needed a user-visible contract. The design now specifies stable invalid/collision errors, generic retryable handling for other failures, transaction rollback, and confirmation-pending state.
8. **Safe leaderboard query:** the public API needed a narrow query and response contract. The design now specifies the server-only fixed-column query, ranking and empty response, no-cache behavior, and excludes private fields.
9. **Retired puzzle visibility:** historical rankings needed a route even after a puzzle leaves the picker. The design now exposes published and retired versions in leaderboard options while the picker remains published-only.
10. **Run timing and response-loss behavior:** the authoritative start point, retries, reload behavior, and “New Best” rule needed definition. The design now uses successful database insertion as the ranked start, idempotent start keys, same-key submission retries, and only shows “New Best” from a completion response that reports it.
11. **Concurrent runs and cleanup:** unbounded concurrent state needed an explicit choice. The design allows multiple concurrent runs, constrains start rates, expires runs after 24 hours, and prunes in batches during game operations.
12. **Git answer exposure:** the repository plan needed a concrete exclusion and verification procedure. The design now requires path/history cleanup and reachable-history/content scanning before publishing, and says already-public answers must be treated as exposed.

## Scope dispositions

- Pagination, routine stale-row housekeeping beyond bounded request-time cleanup, immediate refresh of already-open leaderboard screens, and operational backup cadence are not blockers for the first release; they have safe defaults or are documented as operational concerns.
- No semantic clue-quality validation or catalog review was added because the user explicitly said all creator-provided puzzles are valid and the catalog should not validate/review them.
