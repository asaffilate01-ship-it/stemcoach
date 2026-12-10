// @vitest-environment jsdom
import { cleanup,fireEvent,render,screen } from "@testing-library/react";
import { afterEach,describe,expect,it,vi } from "vitest";
import { TeacherActionInbox } from "@/components/learning/TeacherActionInbox";
import type { TriageItem } from "@/lib/teacherTriage";
const item=(id:string,reason:TriageItem["reason"]):TriageItem=>({assignmentId:id,classId:"class",className:"Physics",title:"Assignment "+id,dueAt:null,returned:3,incomplete:reason==="overdue"?2:0,scored:reason==="review"?1:0,lowScores:reason==="review"?1:0,unverified:reason==="check"?1:0,reason});
afterEach(cleanup);
describe("teaching action inbox",()=>{
 it("filters suggestions and selects the exact source report",()=>{
  const open=vi.fn();
  render(<TeacherActionInbox items={[item("one","overdue"),item("two","review"),item("three","check")]} language="en" onOpen={open}/>);
  fireEvent.click(screen.getByRole("button",{name:"Past deadline (1)"}));
  expect(screen.getByRole("button",{name:"Past deadline (1)"})).toHaveAttribute("aria-pressed","true");
  expect(screen.queryByText("Assignment two")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Open assignment report"}));
  expect(open).toHaveBeenCalledWith(item("one","overdue"));
  fireEvent.click(screen.getByRole("button",{name:"Verify records (1)"}));
  expect(screen.getByText("Assignment three")).toBeTruthy();
 });
 it("does not claim all students completed work when evidence is empty",()=>{
  render(<TeacherActionInbox items={[]} language="en" onOpen={()=>{}}/>);
  expect(screen.getByRole("status").textContent).toContain("not proof");
  expect(screen.queryByRole("button",{name:"Open assignment report"})).toBeNull();
 });
});
