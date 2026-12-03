import React from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { formatEth } from "../../lib/ethereum/format";
import styles from "./EventClaimCard.module.css";

export function EventClaimCard({ eventId, claim, hasBet, loading, error, wallet, pending, onRefresh, onClaim }) {
  const amount = formatEth(claim.monto, 18);
  const available = wallet.account && claim.disponible && !loading && !error;
  let message = "Esta cuenta no apostó en el evento.";
  if (!wallet.account) message = "Conecta la cuenta con la que apostaste para consultar tu cobro.";
  else if (loading) message = "Consultando el cobro disponible…";
  else if (error) message = error;
  else if (claim.yaCobrado) message = "El importe ya se transfirió a esta cuenta.";
  else if (available) message = claim.esReembolso
    ? "Recupera lo que apostaste en este evento."
    : "Reclama el importe que te corresponde del pozo.";
  else if (hasBet) message = "Esta cuenta apostó a la opción perdedora.";

  return (
    <Card className={`${styles.claim} ${available ? styles.available : ""}`} aria-busy={loading}>
      <div className={styles.body}>
        <span className={styles.mark}><Icon name={claim.yaCobrado ? "check" : "wallet"} size={20} /></span>
        <div>
          <h3>{available ? (claim.esReembolso ? "Reembolso disponible" : "Premio disponible") : "Estado de cobro"}</h3>
          <p role={error ? "alert" : "status"}>{message}</p>
        </div>
      </div>
      <div className={styles.action}>
        {!wallet.account && <Button variant="secondary" onClick={wallet.connect} disabled={wallet.isConnecting}>Conectar MetaMask</Button>}
        {wallet.account && error && <Button variant="secondary" onClick={onRefresh}>Reintentar</Button>}
        {wallet.account && claim.yaCobrado && !loading && <Badge tone="success">Ya cobrado</Badge>}
        {available && (
          <Button onClick={() => onClaim(eventId)} disabled={wallet.isWrongNetwork || pending}>
            {pending ? "Procesando…" : `Reclamar ${amount} ETH`}
          </Button>
        )}
      </div>
    </Card>
  );
}
