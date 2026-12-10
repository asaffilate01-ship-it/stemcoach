# December 2026 release consolidation and teaching follow-ups

## Q&A reasoning and shared-device privacy (#43)
The twelve formative reasoning lessons and their 96 self-checks from #43 are already in main: the four nextReasoning source files, the server tutorial catalog and the next-reasoning-expansion tests are byte-identical to that PR. The current Q&A implementation uses qaStorageKeys in qaReviewFocus, account-keyed workspace remounting and explicit notices; the missing guest/account regression tests were adapted to those current contracts.

These materials are formative drafts, not independently accredited or exam-board-approved questions. Browser-local metadata is not encrypted, automatically transferred or imported from unknown legacy owners. See current catalogue tests for totals, rather than assuming old release counts.

## Teacher inbox
The new deterministic triage considers only currently returned, teacher-owned class and assignment evidence. Counts are bounded by existing server reads, not a full roster. Duplicate or invalid rows do not become marks; missing rows are not assumed to be noncompletion. A score below 60% is a local review suggestion, not an official grade threshold. No learner names/IDs are included in the suggested follow-up cards. Opening a suggestion shows its existing source assignment report. No model call, automatic assignment, message, or grade write.

## Release boundary
No hosted database migration or provider call. Verify actual role/tenant isolation, refreshed permissions, accessibility and rendered devices before deployment acceptance. Keep #36 (partner entitlements), #8/#20 (private caching and assessment), #28 (server grading integrity), and #5 (offboarding) subject to their separate backend acceptance gates; this change does not replace them.
