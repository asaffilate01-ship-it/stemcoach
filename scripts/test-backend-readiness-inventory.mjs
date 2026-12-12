import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const db=new PGlite();
try{
 await db.exec(`
  CREATE ROLE anon;
  CREATE ROLE authenticated;
  CREATE ROLE service_role;
  CREATE TABLE public.attempts(id integer, answer text);
  INSERT INTO public.attempts VALUES(1,'private synthetic answer');
  GRANT SELECT ON public.attempts TO authenticated;
  CREATE TABLE public.education_partner_bindings(id integer);
  ALTER TABLE public.education_partner_bindings ENABLE ROW LEVEL SECURITY;
  CREATE POLICY synthetic_read ON public.education_partner_bindings FOR SELECT TO authenticated USING (true);
  GRANT SELECT ON public.education_partner_bindings TO authenticated;
  CREATE VIEW public.questions_safe AS SELECT id FROM public.attempts;
  GRANT SELECT ON public.questions_safe TO anon;
  CREATE FUNCTION public.consume_coach_rate_limit(uuid,integer,integer) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$ SELECT true $$;
  REVOKE ALL ON FUNCTION public.consume_coach_rate_limit(uuid,integer,integer) FROM PUBLIC;
  GRANT EXECUTE ON FUNCTION public.consume_coach_rate_limit(uuid,integer,integer) TO service_role;
  CREATE FUNCTION public.get_my_partner_course_preview() RETURNS jsonb
    LANGUAGE sql SECURITY DEFINER AS $$ SELECT '[]'::jsonb $$;
 `);
 const sql=await readFile(new URL("../docs/staging/backend-readiness-inventory.sql",import.meta.url),"utf8");
 await db.exec("BEGIN READ ONLY");
 const {rows}=await db.query(sql);
 await db.exec("ROLLBACK");
 const find=object=>rows.find(row=>row.object===object);
 assert.equal(find("Supabase database roles").status,"observed");
 assert.equal(find("public.attempts").status,"review");
 assert.equal(find("public.attempts").evidence.rls_enabled,false);
 assert.equal(find("public.questions_safe").status,"review");
 assert.equal(find("public.education_partner_bindings").status,"review");
 assert.equal(find("public.tuition_learning_shares").status,"missing");
 assert.equal(find("public.consume_coach_rate_limit(uuid,integer,integer)").status,"observed");
 assert.equal(find("public.get_my_partner_course_preview()").status,"review");
 assert.equal(find("public.register_institution(text,text)").status,"missing");
 assert.ok(!JSON.stringify(rows).includes("private synthetic answer"));
 assert.equal(Number((await db.query("SELECT count(*) AS n FROM public.attempts")).rows[0].n),1);
 console.log("Backend metadata inventory fixture passed: missing objects, RLS, view and grants, read-only execution and no private records.");
}finally{await db.close();}
