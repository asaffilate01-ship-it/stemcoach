# STEMCoach student add-on contract (v1 discovery)
 
STEMCoach supports independent accounts and education-partner accounts. The public route below is an **entry/discovery hint**, not an SSO or entitlement endpoint.

| Product | Entry route |
|---|---|
| Standalone | /education-partners?source=standalone |
| Skillfinch | /education-partners?source=skillfinch |
| UniPathway | /education-partners?source=unipathway |
| TrainDirekt | /education-partners?source=traindirekt |
| Ilmvero / SchoolDash | /education-partners?source=ilmvero |

Use the operator-confirmed STEMCoach HTTPS origin. Do not append email addresses, student IDs, credentials, course IDs, payment details or access tokens. The partner's existing institution-approved activation process remains the source of its local request status. STEMCoach independently verifies access. The public entry restores after sign-in for an existing onboarded student; first-time users complete normal onboarding and can return through Student access.

## Current implementation

- Public discovery is available without login. Signed-in users can open their own education connections.
- `get_my_partner_course_preview` is the existing account-scoped read-only contract: source_product, institution_name, curriculum, subject, valid_until. Existing database product ID `unipathways` maps to the UniPathway display brand.
- A reviewed course mapping is not a sponsorship, SSO assertion, entitlement, official grade or permission to transfer progress. The course list validates shape, expiry, and known sources; unsupported curriculum/subject combinations have no practice link.
- Course practice links preserve subject and curriculum; protected practice and entitlement checks remain authoritative.
- Preview errors do not disable independent study. No automatic cross-platform transfer or new database writes.

## Production integration gates (not activated by this PR)

1. Verify exact registered partner tenants and active, non-expired enrolments using server-to-server authentication, scoped to the partner and institution. Never match accounts on an unverified email or a browser source hint.
2. Explicit account linking with verified identity, short-lived single-use signed assertions, audience and issuer checks, nonce/replay protection, auditable consent and revocation.
3. Activate the institution-sponsored benefit only through a verified entitlement; the Skillfinch student benefit is conditional and its source system retains local request/approval. UniPathway sponsorship rules require operator confirmation. Preserve independent purchasing and billing.
4. Apply and verify the existing staged partner SQL only in an authorised test environment before a separately approved production rollout; test RLS, tenant boundaries, disabled/expired/revoked enrolments, course maps and fair-use limits.
5. Share only learner-consented, purpose-limited progress summaries, not raw answers, chat, exam keys, official qualification grades or unrelated records. Add retries, idempotency, audit evidence, and revocation.
6. Consider LTI 1.3 / OIDC resource launches and names/roles integration when the partner supports it; use an audited library, not a custom trust protocol. AI/MCP tools must use account-scoped read-only learning context by default, and cannot activate billing, publish content or change official grades.

Acceptance: test both standalone and partner routes, existing and new accounts, unverified/expired/malformed mappings, unsupported catalogues, unauthorised tenant access, mobile/tablet/desktop layouts and keyboard navigation. Verify actual deployment and partner-link configuration separately.

## Staged progress exchange contract (12 December 2026)

See [partner progress contract](staging/partner-progress-contract.mjs) and run `npm run test:partner-contract`. This is an executable staging-only validation and receipt-correlation fixture, not an active API. Pairwise opaque binding and learner link IDs are still pseudonymous personal data. Authenticate both services, verify consent, identity and current enrolment on both sides, and enforce real transactionally unique event IDs with immutable digest and durable receipt, retry policy, revocation, destination permissions and retention before activation. The fixture uses a 24-hour event-age limit; confirm production retry policy. Never accept the trusted context from a browser or request body. A matching digest does not authenticate a recipient or establish delivery. No network, database or payment activation is included.
