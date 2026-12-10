import { createRoot } from "react-dom/client";
import { ThemeProvider } from "./hooks/useTheme";
import App from "./App.tsx";
import { purgeLegacyQuestionCaches } from "./lib/questionCache";
import { startPwaInstall } from "./lib/pwaInstall";
import "./i18n";
import "./index.css";

void purgeLegacyQuestionCaches();
startPwaInstall(window);

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>
);
