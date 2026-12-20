import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/anton/latin-400.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-800.css";
import "./estilos.css";
import App from "./App";
import { registrarServiceWorker } from "./actualizar";

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);

// Modo sin conexión (PWA). Algunos entornos, como la vista previa dentro de Claude, no lo permiten.
if (import.meta.env.PROD) {
  try {
    registrarServiceWorker();
  } catch { /* sin service worker: la app funciona igual, pero no sin conexión */ }
}
