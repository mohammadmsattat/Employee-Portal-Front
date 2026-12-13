import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./i18n";
import { applyTheme } from "./hooks/useTheme";
import { startGlassGlow } from "./lib/glassGlow";
import RTLWrapper from "./providers/RTLWrapper.tsx";

applyTheme();
startGlassGlow();

createRoot(document.getElementById("root")!).render(
  <RTLWrapper>
    <App />
  </RTLWrapper>,
);
