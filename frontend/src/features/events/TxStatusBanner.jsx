import React from "react";
import { Icon } from "../../components/ui/Icon";
import { Toast } from "../../components/ui/Toast";
import { getOtterscanTxUrl } from "../../lib/ethereum/otterscan";
import styles from "./TxStatusBanner.module.css";

const progressMessages = {
  validating: ["Verificando operación", "Consultando el saldo y las reglas del contrato."],
  awaiting_signature: ["Confirma en MetaMask", "Abre tu billetera para revisar y firmar la operación."],
  confirming: ["Transacción enviada", "Esperando la confirmación de Ethereum local."],
};

export function TxStatusBanner({ txState, onDismiss }) {
  if (!txState || txState.status === "idle") return null;

  const progress = progressMessages[txState.status];
  const url = getOtterscanTxUrl(txState.txHash);
  const succeeded = txState.status === "confirmed";
  const title = progress?.[0] ?? (succeeded ? "Transacción confirmada" : "No se pudo completar la operación");
  const message = progress?.[1] ?? (succeeded ? txState.label : txState.errorMessage);

  return (
    <div className={styles.viewport}>
      <Toast
        key={`${txState.actionKey}-${txState.status}`}
        title={title}
        tone={progress ? "progress" : succeeded ? "success" : "error"}
        pending={Boolean(progress)}
        onDismiss={progress ? undefined : onDismiss}
      >
        <p>{message}</p>
        {url && (
          <a href={url} target="_blank" rel="noreferrer">
            Ver en Otterscan <Icon name="external" size={14} />
          </a>
        )}
      </Toast>
    </div>
  );
}
