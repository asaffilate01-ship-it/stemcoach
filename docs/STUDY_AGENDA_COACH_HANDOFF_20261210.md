# Standalone study agenda and coach handoff

- /study-agenda uses the existing learner-owned mastery RPC, not a partner membership query. The existing education-connections page remains available for verified institutions, course mappings and student access.
- Student/admin route guard and canonical same-app sign-in return. Mobile Today tab replaces the public Home tab when the learner dashboard is the active workspace; the header still provides Home. Teacher/parent/reviewer navigation remains separate.
- Suggested topic practice preserves its exact curriculum and topic. The AI coach's practice action preserves the verified curriculum.
- Preparing a coach question passes an account-bound, subject/curriculum-scoped local route state. The receiving screen rechecks the authenticated account and current saved curriculum, creates an editable hint-first draft, and consumes the route state. No model call is made until the learner explicitly sends the question. The draft contains the selected topic and curriculum, not scores, mastery counts, institution names, student IDs or enrolments.
- No new subscription, entitlement, model provider, API endpoint or database migration. AI availability continues to depend on existing quota and account checks. Do not claim partner SSO, automatic sponsored-seat activation or progress transfer.
- Verify new and existing learners, both supported UI locales, account switching, denied/empty mastery responses, partner connection independence and mobile/tablet/desktop accessibility. Hosted RLS and production device acceptance remain separate.
