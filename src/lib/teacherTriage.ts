/** Local classroom triage. Counts describe returned, validated result rows,
 * never the full class roster, a predicted grade, or an automated intervention. */
export type TriageClass={id:string;teacher_id:string;name:string};
export type TriageAssignment={id:string;class_id:string;teacher_id:string;title:string;due_date:string|null};
export type TriageResult={assignment_id:string;class_id:string;student_id:string;completed_at:string|null;score:number;total:number;answered_count:number};
export type TriageReason="overdue"|"review"|"check";
export type TriageItem={assignmentId:string;classId:string;className:string;title:string;dueAt:string|null;returned:number;incomplete:number;scored:number;lowScores:number;unverified:number;reason:TriageReason};
const validCount=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
const validDate=(n:unknown):n is string=>typeof n==="string"&&Number.isFinite(Date.parse(n));

export function buildTeacherTriage(accountId:string,classes:readonly TriageClass[],assignments:readonly TriageAssignment[],results:readonly TriageResult[],now:number,selectedClass:string|null=null):TriageItem[]{
  if(!accountId||!Number.isFinite(now))return [];
  const classMap=new Map(classes.filter(row=>row.teacher_id===accountId&&(!selectedClass||row.id===selectedClass)).map(row=>[row.id,row]));
  const assignmentMap=new Map(assignments.filter(row=>row.teacher_id===accountId&&classMap.has(row.class_id)).map(row=>[row.id,row]));
  const grouped=new Map<string,Map<string,TriageResult[]>>();
  for(const row of results){
    const assignment=assignmentMap.get(row.assignment_id);
    if(!assignment||assignment.class_id!==row.class_id||typeof row.student_id!=="string"||!row.student_id)continue;
    if(!grouped.has(row.assignment_id))grouped.set(row.assignment_id,new Map());
    const group=grouped.get(row.assignment_id)!;
    group.set(row.student_id,[...(group.get(row.student_id)??[]),row]);
  }
  const items:TriageItem[]=[];
  for(const assignment of assignmentMap.values()){
    const rows=grouped.get(assignment.id)??new Map<string,TriageResult[]>();
    let incomplete=0,scored=0,lowScores=0,unverified=0;
    for(const entries of rows.values()){
      if(entries.length!==1){unverified++;continue;}
      const row=entries[0];
      if(!validCount(row.total)||row.total===0||!validCount(row.answered_count)||row.answered_count>row.total){unverified++;continue;}
      if(row.completed_at===null){incomplete++;continue;}
      if(!validDate(row.completed_at)||!validCount(row.score)||row.score>row.total){unverified++;continue;}
      scored++;
      if(row.score/row.total<0.6)lowScores++;
    }
    const dueAt=validDate(assignment.due_date)?assignment.due_date:null;
    // No returned rows is an evidence limitation, not proof nobody has started.
    const reason:TriageReason|null=dueAt&&Date.parse(dueAt)<now&&incomplete>0?"overdue":
      lowScores>0?"review":unverified>0?"check":null;
    if(reason)items.push({assignmentId:assignment.id,classId:assignment.class_id,className:classMap.get(assignment.class_id)!.name,
      title:assignment.title,dueAt,returned:rows.size,incomplete,scored,lowScores,unverified,reason});
  }
  const priority:Record<TriageReason,number>={overdue:0,check:1,review:2};
  return items.sort((a,b)=>priority[a.reason]-priority[b.reason]||
    b.incomplete-a.incomplete||b.lowScores-a.lowScores||a.title.localeCompare(b.title)||a.assignmentId.localeCompare(b.assignmentId));
}
