import { act,cleanup,fireEvent,render,screen,waitFor } from "@testing-library/react";
import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
import { MemoryRouter,useLocation } from "react-router-dom";
import SelectSubjects from "@/pages/SelectSubjects";

const fake=vi.hoisted(()=>({user:{id:"a"},invoke:vi.fn(),rpc:vi.fn(),from:vi.fn()}));
vi.mock("@/hooks/useAuth",()=>({useAuth:()=>({user:fake.user,loading:false})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{functions:{invoke:fake.invoke},rpc:fake.rpc,from:fake.from}}));
vi.mock("@/components/layout/AppHeader",()=>({AppHeader:()=>null}));
vi.mock("@/components/layout/PageTransition",()=>({PageTransition:({children}:{children:React.ReactNode})=><>{children}</>}));
vi.mock("@/hooks/useDocumentTitle",()=>({useDocumentTitle:()=>{}}));
const access=(account:string,subjects=["mathematics"],levels=["gcse"])=>({granted:false,new_questions:0,quota:{user_id:account,total_questions:5000,used_questions:20,subjects,levels}});
const CurrentPath=()=>{const l=useLocation();return <span data-testid="current-path">{l.pathname+l.search}</span>;};
const wrap=(path="/select-subjects?checkout=success&session_id=cs_test_123")=><MemoryRouter initialEntries={[path]}><SelectSubjects/><CurrentPath/></MemoryRouter>;
beforeEach(()=>{fake.user={id:"a"};fake.invoke.mockReset();fake.rpc.mockReset();fake.from.mockReset();});
afterEach(cleanup);
describe("checkout recovery workflow",()=>{
 it("does not invoke a verifier with malformed or duplicate session IDs",async()=>{
   render(wrap("/select-subjects?session_id=cs_a&session_id=cs_b"));
   await screen.findByRole("heading",{name:"Access not yet verified"});
   expect(fake.invoke).not.toHaveBeenCalled();
   expect(screen.queryByRole("button",{name:"Retry verification"})).not.toBeInTheDocument();
 });
 it("keeps a failed check on the same return and retries the exact ID without starting another purchase",async()=>{
   fake.invoke.mockResolvedValueOnce({data:null,error:new Error("offline")}).mockResolvedValueOnce({data:access("a"),error:null});
   render(wrap());
   await screen.findByRole("heading",{name:"Access not yet verified"});
   expect(screen.getByTestId("current-path")).toHaveTextContent("/select-subjects?checkout=success&session_id=cs_test_123");
   fireEvent.click(screen.getByRole("button",{name:"Retry verification"}));
   await screen.findByRole("heading",{name:"Your question pack is available"});
   expect(fake.invoke.mock.calls).toEqual([["verify-purchase",{body:{sessionId:"cs_test_123"}}],["verify-purchase",{body:{sessionId:"cs_test_123"}}]]);
   expect(screen.queryByText("Payment confirmed!")).not.toBeInTheDocument();
 });
 it("ignores an earlier account's late reply",async()=>{
   let complete!:(value:unknown)=>void;
   fake.invoke.mockReturnValueOnce(new Promise(resolve=>{complete=resolve;})).mockResolvedValueOnce({data:access("b"),error:null});
   const {rerender}=render(wrap());
   await waitFor(()=>expect(fake.invoke).toHaveBeenCalledTimes(1));
   fake.user={id:"b"};rerender(wrap());
   await screen.findByRole("heading",{name:"Your question pack is available"});
   await act(async()=>complete({data:{...access("a"),quota:{...access("a").quota,total_questions:99999}},error:null}));
   expect(screen.queryByText(/99,979/)).not.toBeInTheDocument();
 });
});
