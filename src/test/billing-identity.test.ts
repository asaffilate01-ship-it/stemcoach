import { describe, expect, it } from "vitest";
import { grantForPrice, PRODUCT_GRANTS } from "../../supabase/functions/_shared/productCatalog";
import { resolveBillingBinding, ownsPaidPackSession, validCheckoutSessionId, verifiedSinglePack } from "../../supabase/functions/_shared/billingIdentity";
const customer = (id:string, owner?:string) => ({id,metadata:owner?{stemcoach_user_id:owner}:{}});
const list = (...data: ReturnType<typeof customer>[]) => ({data,has_more:false});
const session = {status:"complete",mode:"payment",payment_status:"paid",metadata:{user_id:"a"}};
const price = Object.keys(PRODUCT_GRANTS)[0];
describe("billing account and purchase validation", () => {
  it("does not authorize email-only, foreign or ambiguous customers", () => {
    expect(resolveBillingBinding("a",list(customer("cus_A"))).kind).toBe("review");
    expect(resolveBillingBinding("a",list(customer("cus_A","b"))).kind).toBe("review");
    expect(resolveBillingBinding("a",list(customer("cus_A","a"),customer("cus_B","a"))).kind).toBe("review");
    expect(resolveBillingBinding("a",{...list(customer("cus_A","a")),has_more:true}).kind).toBe("review");
    expect(resolveBillingBinding("a",list(customer("cus_A","a"),customer("cus_B","b")))).toEqual({kind:"owned",customerId:"cus_A"});
    expect(resolveBillingBinding("a",list())).toEqual({kind:"new"});
  });
  it("requires a completed paid one-time session bound to the authenticated account", () => {
    expect(ownsPaidPackSession(session,"a")).toBe(true);
    expect(ownsPaidPackSession(session,"b")).toBe(false);
    expect(ownsPaidPackSession({...session,mode:"subscription"},"a")).toBe(false);
    expect(ownsPaidPackSession({...session,status:"open"},"a")).toBe(false);
    expect(ownsPaidPackSession({...session,payment_status:"unpaid"},"a")).toBe(false);
  });
  it("does not treat inherited object properties as catalogue entries", () => {
    for(const invalid of ["constructor","__proto__","toString","not-a-price",null])expect(grantForPrice(invalid)).toBeNull();
  });
  it("rejects partial, mixed and quantity-mismatched grants", () => {
    const one = {price:{id:price},quantity:1};
    expect(verifiedSinglePack({data:[one],has_more:false})).toEqual(PRODUCT_GRANTS[price]);
    expect(verifiedSinglePack({data:[one],has_more:true})).toBeNull();
    expect(verifiedSinglePack({data:[one,{price:{id:"foreign"},quantity:1}],has_more:false})).toBeNull();
    expect(verifiedSinglePack({data:[{...one,quantity:2}],has_more:false})).toBeNull();
    expect(verifiedSinglePack({data:[{price:{id:"constructor"},quantity:1}],has_more:false})).toBeNull();
  });
  it("validates explicit session IDs without falling back for malformed ones", () => {
    expect(validCheckoutSessionId("cs_test_123")).toBe(true);
    for(const invalid of [null,"https://evil.example","cs_","cs_"+ "a".repeat(256),{}])expect(validCheckoutSessionId(invalid)).toBe(false);
  });
});
