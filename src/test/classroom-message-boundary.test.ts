import {describe,it,expect} from "vitest";
import {parseClassroomMessages,confirmedClassroomReceipt,CLASSROOM_MESSAGE_LIMIT} from "@/lib/classroomMessages";
const room="11111111-1111-1111-1111-111111111111",other="22222222-2222-2222-2222-222222222222",account="33333333-3333-3333-3333-333333333333";
const row={id:"44444444-4444-4444-4444-444444444444",room_id:room,user_id:account,display_name:"Example learner",message:"Question",created_at:"2026-12-10T18:00:00Z"};
describe("classroom message boundaries",()=>{
 it("accepts validated room history and does not duplicate receipts",()=>{
  expect(parseClassroomMessages([row],room)).toEqual([row]);
  expect(()=>parseClassroomMessages([row,row],room)).toThrow();
 });
 it("rejects cross-room, malformed or oversized history",()=>{
  for(const input of [[{...row,room_id:other}],[{...row,created_at:"bad"}],[{...row,message:""}],Array(CLASSROOM_MESSAGE_LIMIT+1).fill(row),null])expect(()=>parseClassroomMessages(input,room)).toThrow();
 });
 it("requires the exact sender, room and submitted text to confirm delivery",()=>{
  expect(confirmedClassroomReceipt(row,room,account,"Question")).toEqual(row);
  expect(confirmedClassroomReceipt([row],room,account,"Question")).toEqual(row);
  expect(confirmedClassroomReceipt(row,other,account,"Question")).toBeNull();
  expect(confirmedClassroomReceipt(row,room,other,"Question")).toBeNull();
  expect(confirmedClassroomReceipt(row,room,account,"Different")).toBeNull();
  expect(confirmedClassroomReceipt(null,room,account,"Question")).toBeNull();
 });
});
