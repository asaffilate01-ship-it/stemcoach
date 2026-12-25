-- ROLLBACK ONLY. Not applied automatically; kept outside drizzle/migrations on purpose.
-- Reverses the "oq_inbox duplicate identity guard" change for the stemcoach backend.
-- Apply through the managed migration workflow if the change must be undone.
--
-- Pre-change state captured 2026-12-25 (UTC), repository merge 885a59998fcae4fa6256ceef1a31c75afdc7a787,
-- PostgreSQL 17.6, Drizzle history: 2 applied entries, consistent, nothing pending.
--
-- Scope: DDL only. The change adds one trigger function and one BEFORE INSERT trigger.
-- No rows are read into this file and no rows are altered by the change or by this rollback.
--
-- Exact prior definitions of the objects the change touches:
--   function oq_inbox.prevent_duplicate_identity()        : DID NOT EXIST
--   trigger  protect_course_identity on oq_inbox.drafts   : DID NOT EXIST
--   oq_inbox schema: 2 tables (binding, drafts), 0 functions, 0 user triggers, 0 policies, RLS on both
--   schema ACL  {postgres=UC/postgres}; table ACLs {postgres=arwdDxtm/postgres} on both tables
--   oq_inbox.drafts: 0 rows.  oq_inbox.binding: 1 row (contents deliberately not recorded here)
--   public.oq_stage_v1(jsonb): unchanged by this change; md5(pg_get_functiondef) = b0eccc75946a13f0a8198001b65bb574,
--     source identical to drizzle/migrations/0001_omniqora_lms_receiver_inbox.sql
--   Catalog fingerprints before the change (public + oq_inbox):
--     policies 78   md5 13e2dde6f390d3c2359f689e2bcc3520
--     triggers 27   md5 cb161ecc60ec6ce7ee7b613624a584cd
--     functions 76  md5 f0bd6c09d4e29892e67d1484bcfe8879
--     table ACLs 52 md5 47e69addda7ad407f42537b2bd55fd35
--
-- Restoring the prior state = removing the two new objects:
set local lock_timeout='3s';
drop trigger if exists protect_course_identity on oq_inbox.drafts;
drop function if exists oq_inbox.prevent_duplicate_identity();
