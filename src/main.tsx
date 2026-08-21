import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import HouseExperience from "./HouseExperience";
import "./styles.css";

const root = document.getElementById("root");

if (!root) throw new Error("Не найден контейнер #root");

createRoot(root).render(
  <StrictMode>
    <HouseExperience />
  </StrictMode>,
);
