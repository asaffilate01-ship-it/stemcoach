import type { CapacitorConfig } from "@capacitor/cli";

// Production shells must load the packaged, versioned web assets.
// Never grant remote preview-site content the privileged Capacitor app origin.
const config: CapacitorConfig = {
  appId: "app.stemcoach.learn",
  appName: "STEMCoach",
  webDir: "dist",
};

export default config;
