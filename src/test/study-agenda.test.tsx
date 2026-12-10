// @vitest-environment jsdom
import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
import { cleanup,fireEvent,render,screen } from "@testing-library/react";
import { MemoryRouter,Route,Routes,useLocation } from "react-router-dom";
import EducationConnections from "@/pages/EducationConnections";

const mock=vi.hoisted(()=>({rpc:vi.fn(),from:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:mock}));
vi.mock("@/hooks/useAuth",()=>({useAuth:()=>({user:{id:"learner-a"},loading:false})}));
vi.mock("@/hooks/useLearnerCurriculum",()=>({useLearnerCurriculum:()=>({curriculumId:"uk-gcse",loading:false,error:false})}));
vi.mock("@/hooks/useDocumentTitle",()=>({useDocumentTitle:()=>{}}));
vi.mock("@/components/layout/AppHeader",()=>({AppHeader:()=> <header>App header</header>}));
vi.mock("@/components/learning/PartnerCoursePanel",()=>({PartnerCoursePanel:()=> <div>Partner course panel</div>}));
vi.mock("react-i18next",()=>({useTranslation:()=>({t:(key:string)=>key})}));
const evidence={curriculum:"uk-gcse",subject:"mathematics",topic:"Graphs",mastery_score:30,confidence_score:45,attempts:3,correct_attempts:1,next_review_at:"2020-01-01T00:00:00Z"};
function Destination(){const loc=useLocation();return <div data-testid="destination">{JSON.stringify({path:loc.pathname+loc.search,state:loc.state})}</div>;}
beforeEach(()=>{mock.rpc.mockReset();mock.from.mockReset();mock.rpc.mockResolvedValue({data:[evidence],error:null});});
afterEach(cleanup);
describe("standalone learner agenda",()=>{
 it("loads only its own learning evidence without requiring a partner and hands off an unsent local draft",async()=>{
  render(<MemoryRouter initialEntries={["/study-agenda"]}><Routes><Route path="/study-agenda" element={<EducationConnections agendaOnly/>}/><Route path="/ai-tutor" element={<Destination/>}/></Routes></MemoryRouter>);
  const action=await screen.findByRole("link",{name:"agenda.askCoach"});
  expect(screen.queryByText("Partner course panel")).toBeNull();
  expect(mock.from).not.toHaveBeenCalled();
  expect(mock.rpc).toHaveBeenCalledWith("get_learner_mastery_dashboard",{_curriculum:null});
  expect(screen.getByRole("link",{name:"Practise topic"})).toHaveAttribute("href","/practice/mathematics?curriculum=uk-gcse&mode=focus&topic=Graphs");
  fireEvent.click(action);
  const result=JSON.parse(screen.getByTestId("destination").textContent!);
  expect(result.path).toBe("/ai-tutor?subject=mathematics");
  expect(result.state.revisionHandoff).toEqual({accountId:"learner-a",subject:"mathematics",curriculum:"uk-gcse",topic:"Graphs"});
  expect(mock.rpc).toHaveBeenCalledTimes(1);
 });
 it("reports unavailable evidence rather than inventing an empty plan",async()=>{
   mock.rpc.mockResolvedValue({data:null,error:{message:"Denied"}});
   render(<MemoryRouter><EducationConnections agendaOnly/></MemoryRouter>);
   expect(await screen.findByRole("alert")).toHaveTextContent("Your learning evidence could not be loaded");
   expect(screen.queryByRole("link",{name:"agenda.askCoach"})).toBeNull();
 });
});
