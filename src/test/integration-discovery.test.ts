import {describe,it,expect} from "vitest";
import {buildDiscoveryManifest,DISCOVERY_ORIGINS} from "@/lib/integrationDiscovery";
import {EDUCATION_SOURCES,readEducationSource,safeEducationReturn,courseMatchesSource,parsePartnerCourses} from "@/lib/partnerLearning";
describe("public integration discovery",()=>{
 it("creates only known origin and canonical source routes without identity or entitlement",()=>{
   for(const origin of DISCOVERY_ORIGINS)for(const source of EDUCATION_SOURCES){
     const manifest=buildDiscoveryManifest(origin,source.id)!;
     expect(manifest.authorization).toBe(false);expect(manifest.sponsorship).toBe(false);expect(manifest.personalDataTransfer).toBe(false);
     expect(Object.keys(manifest).sort()).toEqual(["access","authorization","launchUrl","origin","personalDataTransfer","schema","source","sponsorship"]);
     const url=new URL(manifest.launchUrl);
     expect(url.origin).toBe(origin);
     expect(url.pathname).toBe("/education-partners");
     expect([...url.searchParams.entries()]).toEqual([["source",source.id]]);
     expect(safeEducationReturn(url.pathname+url.search)).not.toBeNull();
   }
 });
 it("does not accept arbitrary hosts, paths, tokens or source identifiers",()=>{
   for(const origin of ["","http://stemcoach.app","https://stemcoach.app.evil.example","https://stemcoach.app/secret","https://user@stemcoach.app","https://stemcoach.app?token=x"])expect(buildDiscoveryManifest(origin,"standalone")).toBeNull();
   for(const source of ["unknown","skillfinch&token=x","__proto__",null,{}])expect(buildDiscoveryManifest(DISCOVERY_ORIGINS[0],source)).toBeNull();
 });
 it("recognises SchoolDash's existing Ilmvero mapping without authorising access",()=>{
   expect(readEducationSource("ilmvero")).toBe("ilmvero");
   const [course]=parsePartnerCourses([{source_product:"ilmvero",institution_name:"Example school",curriculum:"uk-gcse",subject:"mathematics",valid_until:"2027-01-06T09:00:00Z"}],Date.parse("2026-12-10T00:00:00Z"));
   expect(courseMatchesSource(course,"ilmvero")).toBe(true);
   expect(courseMatchesSource(course,"skillfinch")).toBe(false);
 });
});
