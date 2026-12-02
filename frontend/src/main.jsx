import React from "react";
import { createRoot } from "react-dom/client";

const root = createRoot(document.getElementById("root"));

try {
  const response = await fetch("/deployment/deployment.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const { chainId, address } = await response.json();
  root.render(
    <main>
      <h1>Bethereum</h1>
      <p>Red Ethereum local ({chainId})</p>
      <p>Contrato <code>{address}</code></p>
    </main>,
  );
} catch {
  root.render(
    <main>
      <h1>Bethereum</h1>
      <p role="alert">No se pudo cargar la configuración del contrato.</p>
    </main>,
  );
}
