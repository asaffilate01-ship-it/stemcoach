-- Rehearse on isolated Postgres. Release selector, edge and client together.
create table public.stemcoach_mock_sessions (
 id uuid primary key, learner uuid not null references auth.users on delete cascade,
 subject text not null,curriculum text not null,board text, deadline timestamptz not null,
 items jsonb not null, payload jsonb, receipt jsonb,
 check ((payload is null)=(receipt is null))
);
alter table public.stemcoach_mock_sessions enable row level security;
revoke all on public.stemcoach_mock_sessions from public,anon,authenticated;
create index stemcoach_mock_learner on public.stemcoach_mock_sessions(learner,deadline);

create view public.stemcoach_eligible_mcq with (security_invoker=true) as
select q.* from public.questions q
where q.review_status='published' and q.reviewed_by<>q.academic_verified_by
and q.reviewed_at>=q.academic_verified_at and q.source_url ~ '^https://[^[:space:]]+$'
and length(btrim(q.specification_version))>=5 and cardinality(q.boards)>0
and q.quality_flags='[]'::jsonb and btrim(q.explanation)<>''
and q.question_type in ('mcq','code','data-interpretation','assertion-reason')
and not coalesce(q.allow_multiple_answers,false) and q.difficulty between 1 and 5
and q.points between 1 and 10000 and length(btrim(q.question_text)) between 1 and 12000
and length(btrim(q.topic)) between 1 and 1000
and case when jsonb_typeof(q.options)='array' then
  jsonb_array_length(q.options) between 2 and 8 and q.options ? q.correct_answer
  and (select count(distinct lower(btrim(v))) from jsonb_array_elements_text(q.options) as x(v)
       where length(btrim(v)) between 1 and 2000)=jsonb_array_length(q.options)
  and not exists(select from jsonb_array_elements(q.options) as x(v) where jsonb_typeof(v)<>'string')
else false end;
revoke all on public.stemcoach_eligible_mcq from public,anon,authenticated;

create function public.start_verified_mock(_id uuid,_subject text,_curriculum text,_count int,_minutes int,_board text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); sheet jsonb; selected jsonb;
begin
 if actor is null or _count is null or _count not between 1 and 100 or _minutes is null or _minutes not between 1 and 180
 or public.has_role(actor,'student'::public.app_role) is not true then raise exception 'Invalid session'; end if;
 perform 1 from public.user_quotas where user_id=actor and mock_exams_used<mock_exams_total
 and (cardinality(subjects)=0 or _subject=any(subjects)) for update;
 if not found then raise exception 'Allowance unavailable'; end if;
 if (select count(*) from public.stemcoach_mock_sessions where learner=actor and deadline>now() and receipt is null)>=3 then raise exception 'Session limit'; end if;
 select jsonb_agg(jsonb_build_object('id',v.id,'question_text',v.question_text,'options',v.options,'topic',v.topic,
   'subject',v.subject,'difficulty',v.difficulty,'points',v.points) order by v.id),
   jsonb_agg(jsonb_build_object('id',v.id,'revision',v.review_revision,'hash',v.content_hash) order by v.id)
 into sheet,selected from (select * from public.stemcoach_eligible_mcq where subject=_subject and curriculum=_curriculum
 and (_board is null or _board=any(boards)) order by random() limit _count) v;
 if jsonb_array_length(sheet) is distinct from _count then return '[]'::jsonb; end if;
 insert into public.stemcoach_mock_sessions(id,learner,subject,curriculum,board,deadline,items)
 values(_id,actor,_subject,_curriculum,_board,clock_timestamp()+make_interval(mins=>_minutes)+interval '15 seconds',selected);
 return sheet;
end $$;
revoke all on function public.start_verified_mock(uuid,text,text,int,int,text) from public,anon;
grant execute on function public.start_verified_mock(uuid,text,text,int,int,text) to authenticated;

create function public.finish_verified_mock(_learner uuid,_id uuid,_answers jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.stemcoach_mock_sessions; q record; n int; idx int; a jsonb; answer text;
 correct boolean; score int:=0; results jsonb:='[]'; result jsonb;
begin
 select * into strict s from public.stemcoach_mock_sessions where learner=_learner and id=_id for update;
 if public.has_role(_learner,'student'::public.app_role) is not true then raise exception 'Student required'; end if;
 if s.receipt is not null then
   if s.payload is distinct from _answers then raise exception 'Already graded'; end if;
   return s.receipt;
 end if;
 n:=jsonb_array_length(s.items);
 if s.deadline<clock_timestamp() or jsonb_array_length(_answers) is distinct from n then raise exception 'Invalid sheet'; end if;
 update public.user_quotas set mock_exams_used=mock_exams_used+1 where user_id=_learner
 and mock_exams_used<mock_exams_total and (cardinality(subjects)=0 or s.subject=any(subjects));
 if not found then raise exception 'Allowance unavailable'; end if;
 for idx in 0..n-1 loop
   a:=_answers->idx;
   if (a->>'question_id') is distinct from (s.items->idx->>'id') or jsonb_typeof(a->'answer') is null
     or jsonb_typeof(a->'answer') not in ('string','null') then raise exception 'Answer mismatch'; end if;
   select * into strict q from public.stemcoach_eligible_mcq where id=(a->>'question_id')::uuid and subject=s.subject
    and curriculum=s.curriculum and (s.board is null or s.board=any(boards))
    and review_revision=(s.items->idx->>'revision')::integer and content_hash=s.items->idx->>'hash' for share;
   answer:=a->>'answer';
   if answer is not null and not (q.options ? answer) then raise exception 'Invalid selection'; end if;
   correct:=coalesce(answer=q.correct_answer,false);
   if correct then score:=score+1; end if;
   if answer is not null then
     insert into public.attempts(user_id,question_id,answer,correct) values(_learner,q.id,answer,correct);
   end if;
   results:=results||jsonb_build_array(jsonb_build_object('question_id',q.id,'answer',answer,'correct',correct,
     'correct_answer',q.correct_answer,'explanation',q.explanation,'worked_solution',q.worked_solution));
 end loop;
 -- Formative mock only. Certificate issuance stays outside this pathway.
 result:=jsonb_build_object('score',score,'percent',round(100.0*score/n),'total',n,'results',results,'certificate_issued',false);
 update public.stemcoach_mock_sessions set payload=_answers,receipt=result where id=s.id;
 return result;
end $$;
revoke all on function public.finish_verified_mock(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.finish_verified_mock(uuid,uuid,jsonb) to service_role;
