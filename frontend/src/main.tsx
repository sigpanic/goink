import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import "./index.css";
import "./i18n";
import App from "./App.tsx";
import { DURATION, EASE_OUT } from "./lib/motion";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: DURATION.base, ease: EASE_OUT }}
    >
      <App />
    </MotionConfig>
  </StrictMode>,
);
