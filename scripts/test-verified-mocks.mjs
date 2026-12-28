import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
await db.exec(`create role authenticated;create role anon;create role service_role;
 create schema auth; create table auth.users(id uuid primary key);insert into auth.users values('${id(1)}');
 create function auth.uid() returns uuid language sql as $$select '${id(1)}'::uuid$$;
 create type public.app_role as enum('admin','student');
 create function public.has_role(uuid,public.app_role) returns boolean language sql as $$select $1=auth.uid() and $2='student'$$;
 create table user_quotas(user_id uuid primary key,mock_exams_used int,mock_exams_total int,subjects text[]);
 insert into user_quotas values('${id(1)}',0,1,'{physics}');
 create table attempts(user_id uuid,question_id uuid,answer text,correct boolean);
 create table questions(id uuid primary key,subject text,curriculum text,boards text[],review_status text,reviewed_by uuid,
 academic_verified_by uuid,reviewed_at timestamptz,academic_verified_at timestamptz,source_url text,specification_version text,
 quality_flags jsonb,question_type text,allow_multiple_answers boolean,difficulty int,points int,question_text text,topic text,
 options jsonb,correct_answer text,explanation text,worked_solution text,review_revision int,content_hash text,
 correct_answers text[],mark_scheme text,model_answer text,max_marks int);
 insert into questions select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'physics','gcse','{A}',
 'published','${id(5)}','${id(6)}',now(),now(),'https://example.org/','2026a','[]','mcq',false,2,1,
 'Synthetic problem','topic','["A","B"]','A','Explanation','Working',1,'version',null,null,null,null from generate_series(2,4) i;
 update questions set academic_verified_by=null where id='${id(4)}';`);
for (const path of ["review-inventory", "verified-mocks"])
  await db.exec(await readFile("docs/staging/" + path + ".sql", "utf8"));
const sql = async (s, params = []) => (await db.query(s, params)).rows[0]?.v;
const start = (n, count = 2) =>
  sql("select start_verified_mock($1,'physics','gcse',$2,40,'A') v", [
    id(n),
    count,
  ]);
const finish = (n, answers, actor = 1) =>
  sql("select finish_verified_mock($1,$2,$3::jsonb) v", [
    id(actor),
    id(n),
    JSON.stringify(answers),
  ]);
const used = () => sql("select mock_exams_used v from user_quotas");
assert.equal(
  await sql(
    "select has_function_privilege('authenticated','finish_verified_mock(uuid,uuid,jsonb)','EXECUTE') v",
  ),
  false,
);
await assert.rejects(sql("select * from stemcoach_review_inventory()"));
assert.deepEqual(await start(7, 3), []);
const sheet = await start(7);
await start(8);
assert.equal(sheet.length, 2);
assert(!JSON.stringify(sheet).includes("correct_answer"));
const answers = sheet.map((q, i) => ({
  question_id: q.id,
  answer: i ? "B" : "A",
}));
await assert.rejects(finish(7, answers, 9));
await assert.rejects(finish(7, [answers[0], answers[0]]));
await assert.rejects(finish(7, [answers[0], { ...answers[1], answer: "x" }]));
await db.exec("update questions set review_revision=2");
await assert.rejects(finish(7, answers));
await db.exec("update questions set review_revision=1");
assert.equal(await used(), 0);
assert.equal(await sql("select count(*)::int v from attempts"), 0);
const receipt = await finish(7, answers);
assert.equal(receipt.percent, 50);
assert.deepEqual(await finish(7, answers), receipt);
await assert.rejects(finish(7, answers.slice().reverse()));
await assert.rejects(finish(8, answers));
assert.equal(await used(), 1);
assert.equal(await sql("select count(*)::int v from attempts"), 2);
await db.exec(
  "create or replace function public.has_role(uuid,public.app_role) returns boolean language sql as $$select true$$",
);
assert.equal(
  Number(await sql("select eligible v from stemcoach_review_inventory()")),
  2,
);
await db.close();
console.log(
  "Verified selector, role checks, review revisions, rollback, receipts and allowance passed",
);
