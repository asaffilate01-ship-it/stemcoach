/** Only an exact, canonical checkout session may be passed to the existing verifier. */
export type CheckoutRequest={kind:"legacy"}|{kind:"session";sessionId:string}|{kind:"invalid"};
export function checkoutRequest(search:string):CheckoutRequest{
  const params=new URLSearchParams(search);
  const ids=params.getAll("session_id");
  if(ids.length===0)return {kind:"legacy"};
  if(ids.length!==1||ids[0].length>256||!/^cs_[A-Za-z0-9_]+$/.test(ids[0]))return {kind:"invalid"};
  return {kind:"session",sessionId:ids[0]};
}
const record=(v:unknown):Record<string,unknown>|null=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null;
const count=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const list=(v:unknown):v is string[]=>Array.isArray(v)&&v.length<=100&&v.every(x=>typeof x==="string"&&x.length>0&&x.length<=120);
export type VerifiedAccountAccess={total_questions:number;used_questions:number;subjects:string[];levels:string[]};
export function verifiedAccountAccess(raw:unknown,accountId:string):{quota:VerifiedAccountAccess;newGrant:boolean}|null{
  const response=record(raw),q=record(response?.quota);
  if(!response||!q||response.error||typeof response.granted!=="boolean"||q.user_id!==accountId||
     !count(q.total_questions)||q.total_questions===0||!count(q.used_questions)||q.used_questions>q.total_questions||
     !list(q.subjects)||!list(q.levels))return null;
  if(response.granted&&(!count(response.new_questions)||response.new_questions===0||response.new_questions>q.total_questions))return null;
  if(!response.granted&&response.new_questions!==undefined&&response.new_questions!==0)return null;
  // The legacy verifier returns account quota, not an independently bound
  // receipt for this exact checkout. Do not call this payment confirmation.
  return {quota:{total_questions:q.total_questions,used_questions:q.used_questions,subjects:[...q.subjects],levels:[...q.levels]},newGrant:response.granted};
}

/** Success requires the actual account's saved selections, not a missing or
 * ambiguous RPC reply. Ordering is irrelevant; duplicates are not accepted. */
export function savedSubjectSelection(raw:unknown,accountId:string,subjects:readonly string[],levels:readonly string[]):boolean{
  const row=record(raw);
  if(!row||row.user_id!==accountId||!count(row.total_questions)||row.total_questions===0||!list(row.subjects)||!list(row.levels))return false;
  const equal=(a:readonly string[],b:readonly string[])=>a.length>0&&a.length===b.length&&new Set(a).size===a.length&&new Set(b).size===b.length&&a.every(value=>b.includes(value));
  return equal(row.subjects,subjects)&&equal(row.levels,levels);
}

/** Restore only the existing same-app checkout return through in-app sign-in.
 * This is a navigation hint, never payment or account authorisation. */
export function safeCheckoutReturn(value:unknown):string|null{
  if(value==="/select-subjects"||value==="/select-subjects?checkout=success")return value;
  if(typeof value!=="string"||value.length>350)return null;
  const match=/^\/select-subjects\?checkout=success&session_id=(cs_[A-Za-z0-9_]+)$/.exec(value);
  if(!match||match[0]!==value||match[1].length>256)return null;
  return value;
}
