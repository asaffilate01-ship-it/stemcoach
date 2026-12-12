-- SELECT-only metadata inspection. Run only after independently confirming the
-- operator is connected to the intended STEMCoach database. No table data,
-- function bodies, secrets, policy predicates, or user records are selected.
WITH required_relations(name,kind) AS (
  VALUES ('public.attempts','table'),('public.study_goals','table'),('public.user_stats','table'),
    ('public.questions','table'),('public.questions_safe','view'),('public.purchases','table'),('public.user_quotas','table'),
    ('public.user_roles','table'),('public.tenant_members','table'),('public.tenants','table'),
    ('public.classes','table'),('public.class_members','table'),('public.classroom_messages','table'),('public.parent_links','table'),
    ('public.coach_conversations','table'),('public.coach_request_windows','table'),
    ('public.education_partner_bindings','table'),('public.education_partner_course_maps','table'),
    ('public.education_partner_learner_links','table'),('public.education_partner_course_proposals','table'),
    ('public.tuition_learning_plans','table'),('public.tuition_learning_tasks','table'),
    ('public.tuition_learning_attempts','table'),('public.tuition_learning_shares','table')
), required_functions(signature,access) AS (
  VALUES ('public.grant_verified_purchase(uuid,text,text,integer,integer,integer,text,text)','service'),
    ('public.consume_coach_rate_limit(uuid,integer,integer)','service'),
    ('public.increment_mock_exams_used(uuid)','service'),
    ('public.issue_certificate','inspect'),
    ('public.get_learner_mastery_dashboard(text)','authenticated'),
    ('public.get_my_partner_course_preview()','authenticated'),
    ('public.get_content_release_readiness()','authenticated'),
    ('public.get_question_bank_metrics()','authenticated'),
    ('public.register_institution(text,text)','authenticated'),
    ('public.is_class_participant(uuid)','authenticated'),
    ('public.send_classroom_message(uuid,text)','authenticated'),
    ('public.get_tuition_roster()','authenticated'),
    ('public.get_tuition_guardian_learning()','authenticated')
), roles AS (
  SELECT (SELECT oid FROM pg_catalog.pg_roles WHERE rolname='anon') AS anon_id,
         (SELECT oid FROM pg_catalog.pg_roles WHERE rolname='authenticated') AS authenticated_id,
         (SELECT oid FROM pg_catalog.pg_roles WHERE rolname='service_role') AS service_id
), relation_evidence AS (
  SELECT r.name,r.kind,c.oid,c.relkind,c.relrowsecurity,c.relforcerowsecurity,
    COALESCE(c.reloptions @> ARRAY['security_invoker=true'],false) AS invoker_view,
    (SELECT count(*) FROM pg_catalog.pg_policy p WHERE p.polrelid=c.oid) AS policies,
    pg_catalog.has_table_privilege(roles.anon_id,c.oid,'SELECT') AS anon_select,
    pg_catalog.has_table_privilege(roles.authenticated_id,c.oid,'SELECT') AS authenticated_select,
    pg_catalog.has_table_privilege(roles.anon_id,c.oid,'INSERT') AS anon_insert,
    pg_catalog.has_table_privilege(roles.authenticated_id,c.oid,'INSERT') AS authenticated_insert,
    pg_catalog.has_table_privilege(roles.authenticated_id,c.oid,'UPDATE') AS authenticated_update,
    pg_catalog.has_table_privilege(roles.authenticated_id,c.oid,'DELETE') AS authenticated_delete
  FROM required_relations r CROSS JOIN roles
  LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(r.name)
), function_evidence AS (
  SELECT CASE WHEN f.signature='public.issue_certificate' AND p.oid IS NOT NULL THEN
      'public.issue_certificate('||pg_catalog.pg_get_function_identity_arguments(p.oid)||')' ELSE f.signature END AS signature,
    f.access,p.oid,p.prosecdef,
    EXISTS(SELECT 1 FROM unnest(p.proconfig) AS config(setting) WHERE setting LIKE 'search_path=%') AS search_path_set,
    pg_catalog.has_function_privilege(roles.anon_id,p.oid,'EXECUTE') AS anon_execute,
    pg_catalog.has_function_privilege(roles.authenticated_id,p.oid,'EXECUTE') AS authenticated_execute,
    pg_catalog.has_function_privilege(roles.service_id,p.oid,'EXECUTE') AS service_execute
  FROM required_functions f CROSS JOIN roles
  LEFT JOIN pg_catalog.pg_proc p ON p.oid=pg_catalog.to_regprocedure(CASE WHEN f.access='inspect' THEN NULL ELSE f.signature END)
    OR (f.signature='public.issue_certificate' AND p.proname='issue_certificate' AND p.pronamespace=pg_catalog.to_regnamespace('public'))
)
SELECT 'roles'::text AS kind,'Supabase database roles'::text AS object,
  CASE WHEN anon_id IS NULL OR authenticated_id IS NULL OR service_id IS NULL THEN 'review' ELSE 'observed' END AS status,
  jsonb_build_object('anon_present',anon_id IS NOT NULL,'authenticated_present',authenticated_id IS NOT NULL,'service_role_present',service_id IS NOT NULL) AS evidence
FROM roles
UNION ALL
SELECT 'relation',name,
  CASE WHEN oid IS NULL THEN 'missing'
       WHEN (kind='table' AND relkind NOT IN ('r','p')) OR (kind='view' AND relkind<>'v') THEN 'review'
       WHEN kind='table' AND (NOT relrowsecurity OR policies=0) THEN 'review'
       WHEN kind='view' AND NOT invoker_view AND (anon_select OR authenticated_select) THEN 'review'
       WHEN name IN ('public.education_partner_bindings','public.education_partner_course_maps','public.education_partner_learner_links','public.education_partner_course_proposals','public.tuition_learning_shares') AND
            (anon_select OR authenticated_select OR anon_insert OR authenticated_insert OR authenticated_update OR authenticated_delete) THEN 'review'
       ELSE 'observed' END,
  jsonb_build_object('relation_kind',relkind,'rls_enabled',relrowsecurity,'rls_forced',relforcerowsecurity,
    'policy_count',policies,'security_invoker_view',invoker_view,'anon_select',anon_select,'authenticated_select',authenticated_select,
    'anon_insert',anon_insert,'authenticated_insert',authenticated_insert,'authenticated_update',authenticated_update,'authenticated_delete',authenticated_delete)
FROM relation_evidence
UNION ALL
SELECT 'function',signature,
  CASE WHEN oid IS NULL THEN 'missing'
       WHEN access='inspect' THEN 'review'
       WHEN prosecdef AND NOT search_path_set THEN 'review'
       WHEN access='service' AND (anon_execute IS DISTINCT FROM false OR authenticated_execute IS DISTINCT FROM false OR service_execute IS DISTINCT FROM true) THEN 'review'
       WHEN access='authenticated' AND (anon_execute IS DISTINCT FROM false OR authenticated_execute IS DISTINCT FROM true) THEN 'review'
       ELSE 'observed' END,
  jsonb_build_object('expected_access',access,'security_definer',prosecdef,'search_path_configured',search_path_set,
    'anon_execute',anon_execute,'authenticated_execute',authenticated_execute,'service_role_execute',service_execute)
FROM function_evidence
ORDER BY kind,object;
