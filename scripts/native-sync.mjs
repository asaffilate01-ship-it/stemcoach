import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
const cap = (...args) =>
  execFileSync(
    process.execPath,
    [resolve("node_modules/@capacitor/cli/bin/capacitor"), ...args],
    { stdio: "inherit" },
  );
if (!existsSync("dist/index.html")) throw Error("Run the web build first");
for (const platform of ["android", "ios"])
  if (!existsSync(platform)) cap("add", platform);
const plist = "ios/App/App/Info.plist";
let source = readFileSync(plist, "utf8");
if (!source.includes("NSCameraUsageDescription")) {
  source = source.replace(
    "<dict>",
    "<dict>\n\t<key>NSCameraUsageDescription</key>\n\t<string>Photograph written work to compare with a lesson explanation.</string>",
  );
  writeFileSync(plist, source);
}
cap("sync");
for (const dir of ["android/app/src/main/assets", "ios/App/App"]) {
  const config = JSON.parse(
    readFileSync(dir + "/capacitor.config.json", "utf8"),
  );
  if (
    config.server?.url ||
    config.server?.cleartext ||
    !existsSync(dir + "/public/index.html")
  )
    throw Error("Unsafe or incomplete package");
}
