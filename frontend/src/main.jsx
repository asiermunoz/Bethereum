import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import { App } from "./app/App";
import { loadDeployment } from "./lib/ethereum/deployment";

const root = createRoot(document.getElementById("root"));

try {
  const deployment = await loadDeployment();
  root.render(<App deployment={deployment} />);
} catch (error) {
  root.render(
    <main style={{ padding: "32px", maxWidth: "640px", margin: "0 auto" }}>
      <h1>Bethereum</h1>
      <p role="alert">
        {error?.message || "No se pudo cargar la configuración del contrato."}
      </p>
    </main>,
  );
}
