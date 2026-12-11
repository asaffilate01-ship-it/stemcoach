import {describe,it,expect} from "vitest";
import {checkoutRequest,verifiedAccountAccess,savedSubjectSelection,safeCheckoutReturn} from "@/lib/purchaseRecovery";
const quota={user_id:"a",total_questions:5000,used_questions:20,subjects:["mathematics"],levels:["gcse"]};
describe("payment recovery boundary",()=>{
 it("preserves only an exact single checkout session and rejects ambiguous or malformed IDs",()=>{
   expect(checkoutRequest("?checkout=success&session_id=cs_test_123")).toEqual({kind:"session",sessionId:"cs_test_123"});
   expect(checkoutRequest("")).toEqual({kind:"legacy"});
   for(const search of ["?session_id=","?session_id=bad","?session_id=cs_a&session_id=cs_b","?session_id=cs_"+ "x".repeat(256)])expect(checkoutRequest(search)).toEqual({kind:"invalid"});
 });
 it("accepts positive access for the exact account without claiming a payment receipt",()=>{
   expect(verifiedAccountAccess({granted:false,new_questions:0,quota},"a")).toEqual({quota:{total_questions:5000,used_questions:20,subjects:["mathematics"],levels:["gcse"]},newGrant:false});
   expect(verifiedAccountAccess({granted:true,new_questions:1000,quota},"a")?.newGrant).toBe(true);
 });
 it("does not substitute a false confirmation for unavailable or cross-account evidence",()=>{
   for(const value of [null,{}, {granted:false},{granted:false,quota:{...quota,user_id:"b"}},{granted:false,quota:{...quota,used_questions:5001}},{granted:true,new_questions:0,quota},{granted:false,quota:{total_questions:0,used_questions:0}},{granted:false,quota:{...quota,subjects:null}}])expect(verifiedAccountAccess(value,"a")).toBeNull();
 });
});

describe("saved selection confirmation",()=>{
 it("requires exact account, existing positive quota and exact selected sets",()=>{
   const selected={...quota,subjects:["mathematics","physics"],levels:["gcse","a-level"]};
   expect(savedSubjectSelection(selected,"a",["physics","mathematics"],["a-level","gcse"])).toBe(true);
   for(const invalid of [null,{...selected,user_id:"b"},{...selected,total_questions:0},{...selected,subjects:["mathematics"]},{...selected,subjects:["physics","physics"]}])expect(savedSubjectSelection(invalid,"a",["physics","mathematics"],["a-level","gcse"])).toBe(false);
 });
});

describe("checkout reauthentication return",()=>{
 it("allows only the canonical original same-app verification return",()=>{
   const canonical="/select-subjects?checkout=success&session_id=cs_test_123";
   expect(safeCheckoutReturn(canonical)).toBe(canonical);
   expect(safeCheckoutReturn("/select-subjects")).toBe("/select-subjects");
   expect(safeCheckoutReturn("/select-subjects?checkout=success")).toBe("/select-subjects?checkout=success");
   for(const invalid of [null,"https://evil.example"+canonical,"//evil.example"+canonical,canonical+"&session_id=cs_other",canonical+"&next=https://evil.example",canonical+"#x",canonical+"\n","/select-subjects?checkout=cancelled","/select-subjects?checkout=success&session_id=cs_"+ "x".repeat(256),"/select-subjects/../admin/generate"])expect(safeCheckoutReturn(invalid)).toBeNull();
 });
});
