import { grantForPrice, type ProductGrant } from "./productCatalog.ts";

type Candidate = { id: string; metadata?: Record<string, string> | null; deleted?: boolean };
export type BillingBinding = { kind: "owned"; customerId: string } | { kind: "new" } | { kind: "review" };

/** Email is a discovery hint only. An operator-verified server metadata
 * binding is required before existing billing records may be accessed. */
export function resolveBillingBinding(userId: string, list: { data: Candidate[]; has_more: boolean }): BillingBinding {
  if (!userId || list.has_more) return {kind:"review"};
  const owned = list.data.filter(customer => !customer.deleted && customer.metadata?.stemcoach_user_id === userId && /^cus_[A-Za-z0-9]+$/.test(customer.id));
  if (owned.length === 1) return {kind:"owned",customerId:owned[0].id};
  if (owned.length > 1 || list.data.length > 0) return {kind:"review"};
  return {kind:"new"};
}

export function ownsPaidPackSession(session: { status?: string | null; mode?: string | null; payment_status?: string | null; metadata?: Record<string, string> | null }, userId: string): boolean {
  return Boolean(userId && session.status === "complete" && session.mode === "payment" && session.payment_status === "paid" && session.metadata?.user_id === userId);
}

/** The current SQL grant allows exactly one of the existing standard/topup packs.
 * Never accept a partial or mixed catalogue, hidden next page, or quantity > 1. */
export function verifiedSinglePack(list: {data: readonly {quantity?: number | null; price?: {id?: string} | null}[]; has_more: boolean}): ProductGrant | null {
  if (list.has_more || list.data.length !== 1 || list.data[0].quantity !== 1) return null;
  return grantForPrice(list.data[0].price?.id);
}

export function validCheckoutSessionId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 256 && /^cs_[A-Za-z0-9_]+$/.test(value);
}
