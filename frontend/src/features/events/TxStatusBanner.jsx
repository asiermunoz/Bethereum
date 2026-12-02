import React from "react";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { getOtterscanTxUrl } from "../../lib/ethereum/otterscan";
import { shortenHash } from "../../lib/ethereum/format";
import styles from "./TxStatusBanner.module.css";

export function TxStatusBanner({ txState, onDismiss }) {
  if (!txState || txState.status === "idle") return null;

  if (txState.status === "awaiting_signature") {
    return (
      <Alert tone="warning" title="Esperando firma en MetaMask">
        <span>Confirma la operación «{txState.label}» en la ventana de tu billetera.</span>
      </Alert>
    );
  }

  if (txState.status === "confirming") {
    return (
      <Alert tone="info" title="Confirmando transacción en Ethereum">
        <div className={styles.row}>
          <span>Procesando «{txState.label}» en la red local...</span>
          {txState.txHash && (
            <span className="mono">{shortenHash(txState.txHash)}</span>
          )}
        </div>
      </Alert>
    );
  }

  if (txState.status === "confirmed") {
    const txUrl = getOtterscanTxUrl(txState.txHash);
    return (
      <Alert tone="success" title="Transacción confirmada">
        <div className={styles.row}>
          <span>
            {txState.label} · Hash:{" "}
            <code className="mono">{shortenHash(txState.txHash)}</code>
          </span>
          <div className={styles.actions}>
            {txUrl && (
              <a href={txUrl} target="_blank" rel="noreferrer" className={styles.link}>
                Ver en Otterscan
              </a>
            )}
            <Button size="sm" variant="ghost" onClick={onDismiss}>
              Cerrar
            </Button>
          </div>
        </div>
      </Alert>
    );
  }

  return (
    <Alert tone="error" role="alert" title={`Error en: ${txState.label}`}>
      <div className={styles.row}>
        <span>{txState.errorMessage}</span>
        <Button size="sm" variant="ghost" onClick={onDismiss}>
          Cerrar
        </Button>
      </div>
    </Alert>
  );
}
