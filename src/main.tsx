import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./pages/Appearance"; // side-effect: applies saved UI prefs before render
import { registerSW } from "./lib/registerSW";
import ErrorBoundary from "./components/common/ErrorBoundary";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

// Register service worker (guarded — only in production, non-preview, non-iframe)
registerSW();
