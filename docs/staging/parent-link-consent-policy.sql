-- Review-only release candidate. Apply to an isolated, representative staging database first.
-- Keep service-side link creation and learner-controlled consent separate.
BEGIN;
ALTER TABLE public.parent_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.parent_links FROM PUBLIC, anon, authenticated;
REVOKE INSERT (id,parent_id,child_id,status,link_code,created_at),
       UPDATE (id,parent_id,child_id,status,link_code,created_at)
  ON TABLE public.parent_links FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.parent_links TO authenticated;
GRANT UPDATE (status) ON TABLE public.parent_links TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.parent_links TO service_role;

DROP POLICY IF EXISTS "Parents can create links" ON public.parent_links;
DROP POLICY IF EXISTS "Children can approve links" ON public.parent_links;
CREATE POLICY "Learners can decide own pending or approved links"
  ON public.parent_links FOR UPDATE TO authenticated
  USING (child_id = (SELECT auth.uid()) AND status IN ('pending','approved'))
  WITH CHECK (
    child_id = (SELECT auth.uid())
    AND (
      status = 'rejected'
      OR (
        status = 'approved'
        AND parent_id <> child_id
        AND public.has_role(child_id,'student'::public.app_role)
        AND public.has_role(parent_id,'parent'::public.app_role)
      )
    )
  );

DROP POLICY IF EXISTS "Parents can view child stats" ON public.user_stats;
CREATE POLICY "Learners and approved parents can view recorded stats"
  ON public.user_stats FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (
      public.has_role((SELECT auth.uid()),'parent'::public.app_role)
      AND EXISTS (
        SELECT 1 FROM public.parent_links AS l
        WHERE l.parent_id = (SELECT auth.uid())
          AND l.child_id = user_stats.user_id
          AND l.status = 'approved'
      )
    )
  );
COMMIT;
