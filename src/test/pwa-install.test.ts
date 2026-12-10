import { describe, expect, it, vi } from "vitest";
import { createInstallController, type InstallPrompt } from "@/lib/pwaInstall";

function promptEvent(choice: Promise<{outcome:"accepted"|"dismissed"}>) {
  const event = new Event("beforeinstallprompt",{cancelable:true}) as InstallPrompt;
  Object.defineProperties(event,{prompt:{value:vi.fn().mockResolvedValue(undefined)},userChoice:{value:choice}});
  return event;
}
function setup(installed=false) {
  const target = new EventTarget();
  const controller = createInstallController();
  const dispose = controller.start({target,isIOS:false,isInstalled:()=>installed});
  return {target,controller,dispose};
}
describe("installed PWA lifecycle",()=>{
  it("captures the install prompt before the install page subscribes and uses it once",async()=>{
    const {target,controller} = setup();
    const event = promptEvent(Promise.resolve({outcome:"accepted"}));
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(controller.getSnapshot().status).toBe("available");
    await Promise.all([controller.install(),controller.install()]);
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().status).toBe("requested");
    target.dispatchEvent(new Event("appinstalled"));
    expect(controller.getSnapshot().status).toBe("installed");
  });
  it("returns to manual install when the browser dismisses the prompt",async()=>{
    const {target,controller} = setup();
    target.dispatchEvent(promptEvent(Promise.resolve({outcome:"dismissed"})));
    await controller.install();
    expect(controller.getSnapshot().status).toBe("manual");
  });
  it("does not overwrite confirmed installation with a late promise",async()=>{
    const {target,controller} = setup();
    let resolve!: (value:{outcome:"dismissed"})=>void;
    target.dispatchEvent(promptEvent(new Promise(r=>{resolve=r;})));
    const request=controller.install();
    target.dispatchEvent(new Event("appinstalled"));
    resolve({outcome:"dismissed"});
    await request;
    expect(controller.getSnapshot().status).toBe("installed");
  });
  it("recognises standalone mode and cleans up browser listeners",()=>{
    const {target,controller,dispose}=setup(true);
    expect(controller.getSnapshot().status).toBe("installed");
    dispose();
    target.dispatchEvent(promptEvent(Promise.resolve({outcome:"accepted"})));
    expect(controller.getSnapshot().status).toBe("manual");
  });
});
