import { applyTheme, type Theme } from "@mappy-stars/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { Providers } from "./app/providers";
import { EditorPage } from "./pages/editor";
import { ProjectsPage } from "./pages/projects";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Failed to find the root element");

// Initialize theme
const savedTheme = (localStorage.getItem("theme") as Theme) || "system";
applyTheme(savedTheme);

createRoot(rootElement).render(
  <StrictMode>
    <Providers>
      <BrowserRouter basename="/editor">
        <Routes>
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/:projectId" element={<EditorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </Providers>
  </StrictMode>,
);
