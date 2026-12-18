# STEMCoach delivery programme — 12 December 2026

Scope: P0–P12, ten work packages and fourteen audit sections. Source changes, CI, hosted database/endpoint acceptance and production activation are separate. Preserve all existing staging gates and no live transfers or charges.

| Phase | Next implementation and proof |
| --- | --- |
| P0 | Restore real runner execution; rerun mandatory checks; reconcile #129–132 sequentially and review combined changes; no check bypass. |
| P1 | Read-only inventory on independently verified STEMCoach database; migration/grant/RLS reconciliation; synthetic and hosted role negatives. |
| P2 | #132 navigation and #130 analytics; preserve existing design system and validate actual mobile/tablet/desktop layouts. |
| P3 | Learning continuity, pending receipts, mastery, revision and complete learner journeys; test with synthetic students. |
| P4 | #119 forward port, server-owned exam issue and atomic grading, quota and certificate receipt; contention and rollback tests. |
| P5 | Reviewed curriculum supply, private editorial drafts, academic verification, revision and correction; no unreviewed content promoted as approved. |
| P6 | Reconcile #8/#20, reviewed answer reuse, deterministic checks, scoped read-only tools, provider evaluation and spend controls. |
| P7 | #5 teacher offboarding, teacher/parent role and safeguarding acceptance, institution membership and reporting. |
| P8 | #36 partner seats and entitlements; trusted SSO/LTI/OneRoster agreements; staged progress event and receipt fixture. |
| P9 | Omniqora and VMLab verified service binding; bounded scopes, revocation and failure recovery; no unverified claims. |
| P10 | #122/#131 payment ownership, exact-once grants and Stripe test-mode acceptance; sponsored and direct access separation. |
| P11 | Native signing, PWA update recovery, actual device and accessibility tests; retain safe offline boundaries. |
| P12 | Alerting, backups, restoration exercises, support and operational handover; independently review production evidence. |

The existing draft PRs are not approved for deployment. Do not merge stale branches wholesale. No direct provider, external API, paid service, production database migration or real learner transfer is enabled by this source increment. A completed fixture is not a completed integration. Recheck Actions and actual backend/device evidence before any release claim.
