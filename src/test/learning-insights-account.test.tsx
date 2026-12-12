import {act,cleanup,renderHook,waitFor} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import {useLearningInsights} from "@/hooks/useLearningInsights";
const fake=vi.hoisted(()=>({load:vi.fn()}));
vi.mock("@/lib/loadLearningInsights",()=>({loadLearningInsights:fake.load}));
afterEach(()=>{cleanup();fake.load.mockReset();});
describe("learning insights account isolation",()=>{
 it("does not display an earlier account or accept its late response",async()=>{
   let resolveA!:(v:unknown)=>void;let resolveB!:(v:unknown)=>void;
   fake.load.mockReturnValueOnce(new Promise(r=>{resolveA=r;})).mockReturnValueOnce(new Promise(r=>{resolveB=r;}));
   const {result,rerender}=renderHook(({id}:{id:string|undefined})=>useLearningInsights(id),{initialProps:{id:"a"}});
   rerender({id:"b"});expect(result.current.data).toBeNull();
   await act(async()=>resolveB({sample:2}));expect(result.current.data?.sample).toBe(2);
   await act(async()=>resolveA({sample:50}));expect(result.current.data?.sample).toBe(2);
   rerender({id:undefined});expect(result.current.data).toBeNull();
 });
 it("reports an error and clears it only after a successful retry",async()=>{
   fake.load.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({sample:0});
   const {result}=renderHook(()=>useLearningInsights("a"));
   await waitFor(()=>expect(result.current.error).toBe(true));expect(result.current.data).toBeNull();
   act(()=>result.current.retry());expect(result.current.loading).toBe(true);
   await waitFor(()=>expect(result.current.data?.sample).toBe(0));
 });
});
