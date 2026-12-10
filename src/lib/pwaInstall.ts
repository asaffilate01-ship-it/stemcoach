export interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
type Status = "manual" | "available" | "requesting" | "requested" | "installed" | "failed";
export interface InstallSnapshot { status: Status; isIOS: boolean; }
interface InstallEnvironment {
  target: EventTarget;
  isInstalled: () => boolean;
  isIOS: boolean;
}
/** Captures the browser's one-use prompt before the lazily loaded Install page
 * mounts. No local storage, account data, notification permission or provider. */
export function createInstallController() {
  let snapshot: InstallSnapshot = {status:"manual",isIOS:false};
  let pending: InstallPrompt | null = null;
  let generation = 0;
  const listeners = new Set<() => void>();
  const publish = (status: Status, isIOS = snapshot.isIOS) => {
    snapshot = {status,isIOS};
    listeners.forEach(listener => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  };
  const start = (environment: InstallEnvironment) => {
    const scope = ++generation;
    pending = null;
    publish(environment.isInstalled() ? "installed" : "manual",environment.isIOS);
    const onPrompt = (event: Event) => {
      if (scope !== generation || snapshot.status === "installed" || snapshot.status === "requesting") return;
      const prompt = event as InstallPrompt;
      if (typeof prompt.prompt !== "function" || !prompt.userChoice) return;
      event.preventDefault();
      pending = prompt;
      publish("available");
    };
    const onInstalled = () => {
      if (scope !== generation) return;
      pending = null;
      publish("installed");
    };
    environment.target.addEventListener("beforeinstallprompt",onPrompt);
    environment.target.addEventListener("appinstalled",onInstalled);
    return () => {
      environment.target.removeEventListener("beforeinstallprompt",onPrompt);
      environment.target.removeEventListener("appinstalled",onInstalled);
      if (scope === generation) {
        generation++;
        pending = null;
        publish("manual");
      }
    };
  };
  const isRequesting = () => snapshot.status === "requesting";
  const install = async () => {
    if (!pending || snapshot.status !== "available") return;
    const prompt = pending;
    const scope = generation;
    pending = null;
    publish("requesting");
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      // appinstalled is authoritative; a late browser promise cannot undo it.
      if (scope === generation && isRequesting()) publish(choice.outcome === "accepted" ? "requested" : "manual");
    } catch {
      if (scope === generation && isRequesting()) publish("failed");
    }
  };
  return {start,subscribe,getSnapshot:()=>snapshot,install};
}

export const pwaInstall = createInstallController();

export function startPwaInstall(win: Window) {
  const nav = win.navigator as Navigator & {standalone?: boolean};
  const isIOS = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  return pwaInstall.start({target:win,isIOS,isInstalled:()=>Boolean(nav.standalone || win.matchMedia("(display-mode: standalone)").matches)});
}
