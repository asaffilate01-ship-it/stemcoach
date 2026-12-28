-- Administrators receive only aggregated classwork for approved members of
-- their institution. Personal attempts, unlinked classes, and other tenants
-- are never included. Suppress average marks for fewer than three distinct learners with valid marks.
CREATE OR REPLACE FUNCTION public.get_institution_class_progress(_tenant_id uuid)
RETURNS TABLE(
  class_id uuid,
  class_name text,
  subject text,
  curriculum text,
  learner_enrolments bigint,
  assigned_quizzes bigint,
  completed_submissions bigint,
  average_score_percent numeric
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_institution_admin(_tenant_id) THEN
    RAISE EXCEPTION 'Institution administrator required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT
      c.id,
      c.name,
      c.subject,
      c.curriculum,
      coalesce(learner_count.total, 0)::bigint,
      coalesce(assignment_count.total, 0)::bigint,
      coalesce(completions.total, 0)::bigint,
      CASE
        WHEN coalesce(completions.total, 0) >= 3 AND completions.learners >= 3
          THEN completions.average_percent
        ELSE NULL::numeric
      END
    FROM public.institution_class_links link
    JOIN public.classes c ON c.id = link.class_id
    JOIN public.tenant_members teacher_membership
      ON teacher_membership.tenant_id = link.tenant_id
         AND teacher_membership.user_id = c.teacher_id
         AND teacher_membership.role = 'teacher'
         AND teacher_membership.status = 'approved'
    LEFT JOIN LATERAL (
      SELECT count(DISTINCT cm.user_id)::bigint AS total
      FROM public.class_members cm
      JOIN public.tenant_members learner
        ON learner.user_id = cm.user_id
           AND learner.tenant_id = _tenant_id
           AND learner.status = 'approved'
           AND learner.role = 'student'
      WHERE cm.class_id = c.id
    ) learner_count ON true
    LEFT JOIN LATERAL (
      SELECT count(*)::bigint AS total
      FROM public.assignments a
      WHERE a.class_id = c.id
    ) assignment_count ON true
    LEFT JOIN LATERAL (
      SELECT
        count(*)::bigint AS total, count(distinct s.student_id) filter(where s.total > 0 and s.score between 0 and s.total) as learners,
        round(avg(100.0 * s.score::numeric / nullif(s.total, 0)) filter(where s.total > 0 and s.score between 0 and s.total), 1) AS average_percent
      FROM public.assignment_submissions s
      JOIN public.assignments a ON a.id = s.assignment_id
      JOIN public.class_members cm ON cm.class_id = a.class_id AND cm.user_id = s.student_id
      JOIN public.tenant_members learner
        ON learner.user_id = s.student_id
           AND learner.tenant_id = _tenant_id
           AND learner.status = 'approved'
           AND learner.role = 'student'
      WHERE a.class_id = c.id AND s.completed_at IS NOT NULL
    ) completions ON true
    WHERE link.tenant_id = _tenant_id
    ORDER BY c.created_at DESC
    LIMIT 200;
END;
$$;
REVOKE ALL ON FUNCTION public.get_institution_class_progress(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_institution_class_progress(uuid) TO authenticated;
