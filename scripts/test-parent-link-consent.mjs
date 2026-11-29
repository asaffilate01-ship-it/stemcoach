import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const db=new PGlite();
const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const parent=id(1),child=id(2),other=id(3),stranger=id(4),link=id(10),second=id(11);
let checks=0;
const eq=(actual,expected)=>{assert.deepEqual(actual,expected);checks++;};
try{
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated,anon;
    CREATE TYPE public.app_role AS ENUM ('parent','student','teacher');
    CREATE TABLE public.user_roles(user_id uuid,role public.app_role);
    CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean
      LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
    INSERT INTO user_roles VALUES ('${parent}','parent'),('${child}','student'),('${other}','student');
    CREATE TABLE parent_links(id uuid PRIMARY KEY,parent_id uuid NOT NULL,child_id uuid NOT NULL,status text NOT NULL,link_code text,created_at timestamptz DEFAULT now(),UNIQUE(parent_id,child_id));
    CREATE TABLE user_stats(user_id uuid PRIMARY KEY,total_questions integer NOT NULL);
    INSERT INTO user_stats VALUES ('${child}',12),('${other}',6);
    ALTER TABLE parent_links ENABLE ROW LEVEL SECURITY;
    ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
    GRANT SELECT,INSERT,UPDATE,DELETE ON parent_links TO authenticated,anon;
    GRANT INSERT(parent_id),UPDATE(child_id) ON parent_links TO authenticated;
    GRANT SELECT ON user_stats TO authenticated,anon;
    CREATE POLICY "Children can view links to them" ON parent_links FOR SELECT TO authenticated USING(child_id=auth.uid());
    CREATE POLICY "Parents can view own links" ON parent_links FOR SELECT TO authenticated USING(parent_id=auth.uid());
    CREATE POLICY "Parents can create links" ON parent_links FOR INSERT TO authenticated WITH CHECK(parent_id=auth.uid());
    CREATE POLICY "Children can approve links" ON parent_links FOR UPDATE TO authenticated USING(child_id=auth.uid()) WITH CHECK(child_id=auth.uid() AND parent_id IS NOT NULL AND status IN ('approved','rejected'));
    CREATE POLICY "Parents can view child stats" ON user_stats FOR SELECT TO authenticated USING(user_id=auth.uid() OR EXISTS(SELECT 1 FROM parent_links l WHERE l.parent_id=auth.uid() AND l.child_id=user_stats.user_id AND l.status='approved'));
  `);
  await db.exec(await readFile(new URL("../docs/staging/parent-link-consent-policy.sql",import.meta.url),"utf8"));
  async function as(role,user,sql,args=[]){
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[user??""]);
    await db.exec("SET ROLE "+role);
    try{return await db.query(sql,args);}finally{await db.exec("RESET ROLE");}
  }
  const auth=(user,sql,args=[])=>as("authenticated",user,sql,args);
  const count=async(user)=>(await auth(user,"SELECT count(*)::int AS n FROM user_stats")).rows[0].n;
  const deny=async(user,sql,args=[])=>{await assert.rejects(()=>auth(user,sql,args));checks++;};
  const insert="INSERT INTO parent_links(id,parent_id,child_id,status) VALUES($1,$2,$3,$4)";
  const decide="UPDATE parent_links SET status=$1 WHERE id=$2 RETURNING status";
  await deny(parent,insert,[link,parent,child,"approved"]);
  await deny(parent,insert,[link,parent,child,"pending"]);
  await deny(child,insert,[link,child,other,"pending"]);
  await as("service_role",null,insert,[link,parent,child,"pending"]);
  eq(await count(parent),0);
  eq(await count(child),1);
  eq((await auth(parent,decide,["approved",link])).rows,[]);
  eq((await auth(other,decide,["approved",link])).rows,[]);
  await deny(child,"UPDATE parent_links SET parent_id=$1 WHERE id=$2",[stranger,link]);
  await deny(child,"UPDATE parent_links SET child_id=$1 WHERE id=$2",[other,link]);
  await deny(child,"UPDATE parent_links SET status='pending' WHERE id=$1",[link]);
  eq((await auth(child,decide,["approved",link])).rows,[{status:"approved"}]);
  eq(await count(parent),1);
  eq(await count(stranger),0);
  await as("service_role",null,insert,[second,stranger,child,"pending"]);
  await deny(child,decide,["approved",second]);
  await db.query("DELETE FROM user_roles WHERE user_id=$1",[parent]);
  eq(await count(parent),0);
  eq((await auth(child,decide,["rejected",link])).rows,[{status:"rejected"}]);
  eq((await auth(child,decide,["approved",link])).rows,[]);
  eq(await count(parent),0);
  eq((await as("anon",null,"SELECT count(*)::int AS n FROM user_stats")).rows[0].n,0);
  console.log("Parent link consent: "+checks+" isolated PostgreSQL assertions passed.");
}finally{await db.close();}
