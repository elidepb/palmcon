import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { iniciarCola } from "./lib/cola";
import { recargarSiFaltaUnaParte } from "./lib/recarga";
import "./styles/global.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("No se encontró el nodo raíz.");
}

recargarSiFaltaUnaParte();
iniciarCola();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
