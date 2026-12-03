import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import { App } from "./app/App";
import { Alert } from "./components/ui/Alert";
import { Button } from "./components/ui/Button";
import { loadDeployment } from "./lib/ethereum/deployment";
import styles from "./app/App.module.css";

const root = createRoot(document.getElementById("root"));

async function startApp() {
  root.render(
    <main className={styles.boot}>
      <h1>Bethereum</h1>
      <p role="status">Conectando con Ethereum local…</p>
    </main>,
  );

  try {
    const deployment = await loadDeployment();
    root.render(<App deployment={deployment} />);
  } catch {
    root.render(
      <main className={styles.boot}>
        <h1>Bethereum</h1>
        <Alert tone="error" role="alert" title="El contrato aún no está disponible">
          Comprueba que el despliegue local haya terminado y vuelve a intentarlo.
        </Alert>
        <Button variant="secondary" onClick={startApp}>Reintentar</Button>
      </main>,
    );
  }
}

startApp();
