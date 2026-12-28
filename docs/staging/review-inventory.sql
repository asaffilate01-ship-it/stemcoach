-- Read-only aggregate. Execute only through controlled migrations after rehearsal.
create or replace function public.stemcoach_review_inventory()
returns table(subject text,published bigint,eligible bigint,incomplete bigint)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or public.has_role(auth.uid(),'admin'::public.app_role) is not true then
   raise exception 'Administrator required' using errcode='42501';
 end if;
 return query
 with audit as (
   select q.*,
     coalesce(case when q.question_type='essay' then
       btrim(q.model_answer)<>'' and btrim(q.mark_scheme)<>'' and q.max_marks>0
     when q.question_type='multi-select' then cardinality(q.correct_answers)>0
       and not exists(select from unnest(q.correct_answers) a where nullif(btrim(a),'') is null)
     else btrim(q.correct_answer)<>'' end,false) as complete
   from public.questions q where q.review_status='published'
 )
 select a.subject::text,count(*),count(*) filter(where a.complete and a.reviewed_by<>a.academic_verified_by
   and a.academic_verified_at is not null and a.reviewed_at>=a.academic_verified_at
   and a.source_url ~ '^https://[^[:space:]]+$' and length(btrim(a.specification_version))>=5
   and cardinality(a.boards)>0 and btrim(a.explanation)<>'' and a.quality_flags='[]'::jsonb),
   count(*) filter(where not a.complete)
 from audit a group by a.subject;
end $$;
revoke all on function public.stemcoach_review_inventory() from public, anon;
grant execute on function public.stemcoach_review_inventory() to authenticated;
