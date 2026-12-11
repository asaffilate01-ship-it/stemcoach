export const CLASSROOM_MESSAGE_LIMIT=100;
export type ClassroomMessage={id:string;room_id:string;user_id:string;display_name:string;message:string;created_at:string};
const uuid=(value:unknown):value is string=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

function parseMessage(value:unknown,room:string):ClassroomMessage{
  if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Invalid classroom message");
  const row=value as Record<string,unknown>;
  if(!uuid(row.id)||row.room_id!==room||!uuid(row.user_id)||typeof row.display_name!=="string"||typeof row.message!=="string"||!row.message.trim()||row.message.length>1000||typeof row.created_at!=="string"||!Number.isFinite(Date.parse(row.created_at)))throw new Error("Invalid classroom message");
  return {id:row.id,room_id:room,user_id:row.user_id,display_name:row.display_name,message:row.message,created_at:row.created_at};
}
export function parseClassroomMessages(raw:unknown,room:string):ClassroomMessage[]{
  if(!uuid(room)||!Array.isArray(raw)||raw.length>CLASSROOM_MESSAGE_LIMIT)throw new Error("Invalid classroom history");
  const seen=new Set<string>();
  return raw.map(value=>{
    const message=parseMessage(value,room);
    if(seen.has(message.id))throw new Error("Duplicate message");
    seen.add(message.id);return message;
  }).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||a.id.localeCompare(b.id));
}
/** Only a server receipt with the exact room, sender and submitted text
 * confirms a send; an absent or malformed receipt remains uncertain. */
export function confirmedClassroomReceipt(raw:unknown,room:string,account:string,text:string):ClassroomMessage|null{
  try{
    const candidate=Array.isArray(raw)?(raw.length===1?raw[0]:null):raw;
    const row=parseMessage(candidate,room);
    return row.user_id===account&&row.message===text?row:null;
  }catch{return null;}
}
