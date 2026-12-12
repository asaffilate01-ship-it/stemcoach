import {describe,it,expect} from "vitest";
import {searchNavigationGroups} from "@/lib/navigationSearch";
import {visibleNavigationGroups} from "@/lib/navigationCatalog";
const guest={signedIn:false,rolesLoading:false,roles:["admin"]};
const reviewer={signedIn:true,rolesLoading:false,roles:["reviewer"]};
const student={signedIn:true,rolesLoading:false,roles:["student"]};
const dictionary:Record<string,string>={"nav.subjects":"Fächer","nav.groupStudy":"Lernen","nav.content":"Inhalte"};
const translate=(key:string)=>dictionary[key]??key;
const search=(q:string,context:typeof guest)=>searchNavigationGroups(visibleNavigationGroups(context),q,context,translate).flatMap(g=>g.items.map(i=>i.to));
describe("role-aware workspace search",()=>{
 it("matches localized labels, aliases, multiword searches and route labels",()=>{
   expect(search("facher",guest)).toContain("/subjects");
   expect(search("AI tutor",guest)).toContain("/ai-tutor");
   expect(search("SchoolDash",guest)).toContain("/education-partners");
   expect(search("progress CSV",student)).toContain("/progress-report");
 });
 it("never exposes protected tools through a query or unverified roles",()=>{
   expect(search("admin generate",guest)).toEqual([]);
   expect(search("admin generate",reviewer)).toEqual([]);
   expect(search("Inhalte",reviewer)).toContain("/admin/questions");
   expect(search("Inhalte",{...reviewer,rolesLoading:true})).toEqual([]);
   expect(search("progress CSV",guest)).toEqual([]);
 });
 it("deduplicates and filters the actual supplied catalogue even if upstream passes unrestricted items",()=>{
   const entry={to:"/admin/generate",label:"Generate",roles:["admin"]};
   const publicEntry={to:"/subjects",label:"Subjects"};
   const groups=[{label:"Study",items:[entry,publicEntry]},{label:"More",items:[publicEntry]}];
   expect(searchNavigationGroups(groups,"",guest,x=>x).flatMap(g=>g.items.map(i=>i.to))).toEqual(["/subjects"]);
   expect(search("no-match-123",student)).toEqual([]);
 });
});
