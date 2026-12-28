import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
insert into auth.users select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'fixture'||i||'@example.org',now() from generate_series(1,6)i;
create function auth.uid() returns uuid language sql stable as $$select current_setting('app.actor')::uuid$$;
grant usage on schema auth to authenticated;
create type public.app_role as enum('admin','student','teacher','parent');
create table public.user_roles(user_id uuid,role app_role,primary key(user_id,role));
create table public.tenants(id uuid primary key default gen_random_uuid(),name text,slug text unique,max_students int default 3,logo_url text,primary_color text,secondary_color text,updated_at timestamptz);
create table public.tenant_members(id uuid primary key default gen_random_uuid(),tenant_id uuid,user_id uuid,role text,status text,approved_by uuid,approved_at timestamptz,unique(tenant_id,user_id));
alter table tenant_members enable row level security;
grant select,insert on tenant_members to authenticated;
create table public.classes(id uuid primary key,teacher_id uuid,name text,subject text,curriculum text,created_at timestamptz);
create table public.class_members(class_id uuid,user_id uuid);
create table public.assignments(id uuid,class_id uuid);
create table public.assignment_submissions(assignment_id uuid,student_id uuid,completed_at timestamptz,score int,total int);`);
for (const f of (await readdir("supabase/migrations"))
  .filter((f) => f.startsWith("20261008"))
  .sort())
  await db.exec(await readFile("supabase/migrations/" + f, "utf8"));
await db.exec(await readFile("docs/staging/class-report-privacy.sql", "utf8"));
const run = async (sql, args = []) => (await db.query(sql, args)).rows;
const actor = async (n) =>
  db.exec("reset role;set role authenticated;set app.actor='" + id(n) + "'");
await actor(1);
const [{ org }] = await run(
  "select register_institution('Test School','test-school') org",
);
await run(
  "select update_institution_branding($1,'New School','#123456','#ffffff',null)",
  [org],
);
const [{ token }] = await run(
  "select create_institution_teacher_invite($1,'fixture2@example.org') token",
  [org],
);
await actor(3);
await assert.rejects(
  run("select accept_institution_teacher_invite($1)", [token]),
);
await assert.rejects(
  run("select * from get_institution_class_progress($1)", [org]),
);
await actor(2);
await run("select accept_institution_teacher_invite($1)", [token]);
await assert.rejects(
  run("select accept_institution_teacher_invite($1)", [token]),
);
await db.exec("reset role");
await run(
  "insert into classes values($1,$2,'Synthetic','physics','gcse',now())",
  [id(10), id(2)],
);
await actor(2);
await run("select link_institution_class($1,$2)", [org, id(10)]);
for (let i = 3; i <= 6; i++) {
  await actor(i);
  await assert.rejects(
    run(
      "insert into tenant_members(tenant_id,user_id,role,status) values($1,auth.uid(),'teacher','pending')",
      [org],
    ),
  );
  await run(
    "insert into tenant_members(id,tenant_id,user_id,role,status) values($1,$2,auth.uid(),'student','pending')",
    [id(20 + i), org],
  );
  await actor(1);
  const approve = () =>
    run("select review_institution_member($1,$2,true)", [org, id(20 + i)]);
  if (i === 6) {
    await assert.rejects(approve());
    continue;
  }
  await approve();
  await db.exec("reset role");
  await run("insert into class_members values($1,$2)", [id(10), id(i)]);
  for (let j = 0; j < 3; j++) {
    await run("insert into assignments values($1,$2)", [
      id(100 + i * 10 + j),
      id(10),
    ]);
    await run("insert into assignment_submissions values($1,$2,now(),3,4)", [
      id(100 + i * 10 + j),
      id(i),
    ]);
  }
  await actor(1);
  const [summary] = await run(
    "select * from get_institution_class_progress($1)",
    [org],
  );
  assert.equal(
    i === 5
      ? Number(summary.average_score_percent)
      : summary.average_score_percent,
    i === 5 ? 75 : null,
  );
}
await db.exec("reset role;create role service_role");
await db.exec(
  await readFile(
    "supabase/migrations/20261017160000_partner_course_scopes.sql",
    "utf8",
  ),
);
await db.exec(
  await readFile("docs/staging/partner-preview-products.sql", "utf8"),
);
for (const [i, brand] of [
  "unipathways",
  "traindirekt",
  "skillfinch",
  "ilmvero",
].entries()) {
  const binding = id(300 + i);
  await db.exec("reset role");
  await run(
    "insert into education_partner_bindings(id,tenant_id,source_product,source_institution_id,status,evidence_ref,verified_by,verified_at) values($1,$2,$3,gen_random_uuid(),'verified','synthetic-check',$4,now())",
    [binding, org, brand, id(1)],
  );
  await run(
    "insert into education_partner_course_maps(id,binding_id,source_course_ref,curriculum,subject,status,review_ref,reviewed_at) values($1,$2,'test','uk-gcse','geography','reviewed','synthetic-map',now())",
    [id(310 + i), binding],
  );
  await run(
    "insert into education_partner_learner_links(id,binding_id,stemcoach_user_id,source_learner_id,status,verified_at,verified_until,identity_evidence_ref) values($1,$2,$3,gen_random_uuid(),'verified',now(),now()+interval '1 day','synthetic-link')",
    [id(320 + i), binding, id(3)],
  );
  await run(
    "insert into education_partner_course_proposals(binding_id,learner_link_id,course_map_id,status,effective_from,effective_until,source_approval_ref,reviewed_at) values($1,$2,$3,'reviewed',now(),now()+interval '1 day','synthetic-proposal',now())",
    [binding, id(320 + i), id(310 + i)],
  );
  await actor(3);
  const preview = () => run("select * from get_my_partner_course_preview()");
  assert.deepEqual(
    (await preview()).map((r) => r.source_product),
    [brand],
  );
  await assert.rejects(run("select * from education_partner_learner_links"));
  await actor(4);
  assert.equal((await preview()).length, 0);
  await db.exec("reset role");
  await run(
    "update education_partner_learner_links set status='revoked',revoked_at=now() where binding_id=$1",
    [binding],
  );
  await actor(3);
  assert.equal((await preview()).length, 0);
}
console.log(
  "Four synthetic education sources passed course preview, separation and revocation checks",
);
await db.close();
console.log(
  "Institution onboarding, branding, teacher acceptance, role isolation, capacity, linking and reporting passed",
);
