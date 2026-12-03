import React, { useRef, useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { formatEth } from "../../lib/ethereum/format";
import { TeamIdentity } from "./TeamIdentity";
import styles from "./EventRefereePanel.module.css";

const actions = {
  cerrar: { title: "Confirmar cierre", icon: "check", description: "Se detendrán las nuevas apuestas y podrás publicar el resultado." },
  resolver: { title: "Confirmar resultado", icon: "check" },
  cancelar: { title: "Confirmar cancelación", icon: "warning", description: "Se anulará el encuentro. Cada participante podrá reclamar el total que apostó." },
};

export function EventRefereePanel({
  evento, options, canBet, canResolve, isFinal, wallet, txState, pending, onClose, onResolve, onCancel,
}) {
  const [winner, setWinner] = useState(null);
  const [review, setReview] = useState(null);
  const heading = useRef(null);
  const reviewHeading = useRef(null);
  const chosen = options.find(option => option.num === winner);
  const canReview = { cerrar: canBet, resolver: canResolve && chosen, cancelar: !isFinal };
  const activeReview = canReview[review] ? review : null;
  const result = options.find(option => option.num === evento.opcionGanadora);
  const action = actions[activeReview];
  const locked = wallet.isWrongNetwork || pending;
  const relevantTx = activeReview && txState.actionKey === `${activeReview}-${evento.id}`;

  function openReview(type) {
    setReview(type);
    requestAnimationFrame(() => reviewHeading.current?.focus());
  }

  async function confirmAction() {
    if (locked) return;
    let success;
    if (activeReview === "cerrar") success = await onClose(evento.id);
    if (activeReview === "cancelar") success = await onCancel(evento.id);
    if (activeReview === "resolver" && chosen) {
      success = await onResolve({ idEvento: evento.id, opcionGanadora: chosen.num });
    }
    if (success) {
      setReview(null);
      heading.current?.focus({ preventScroll: true });
    }
  }

  return (
    <Card className={styles.panel} aria-labelledby="referee-title">
      <header className={styles.header}>
        <span className={styles.mark}><Icon name="shield" size={20} /></span>
        <h2 id="referee-title" ref={heading} tabIndex={-1}>Panel del árbitro</h2>
      </header>

      {isFinal ? (
        <div className={styles.final}>
          <strong><Icon name={result ? "check" : "close"} size={18} /> {result ? "Resultado publicado" : "Encuentro cancelado"}</strong>
          {result && <TeamIdentity name={result.name} />}
          <p>{result?.pool ? "Los ganadores pueden reclamar su premio." : "Los participantes pueden reclamar su reembolso."}</p>
        </div>
      ) : (
        <>
          <ol className={styles.steps}>
            <li aria-current={canBet ? "step" : undefined}>
              <span>{canBet ? "1" : <Icon name="check" size={13} />}</span>Cerrar apuestas
            </li>
            <li aria-current={canResolve ? "step" : undefined}>
              <span>2</span>Publicar resultado
            </li>
          </ol>

          {activeReview ? (
            <div className={`${styles.review} ${activeReview === "cancelar" ? styles.reviewDanger : ""}`}>
              <h3 ref={reviewHeading} tabIndex={-1}>{action.title}</h3>
              {activeReview === "resolver" ? (
                <>
                  <TeamIdentity name={chosen.name} />
                  <p>{chosen.pool === 0n
                    ? "Esta opción no recibió apuestas. Los participantes podrán reclamar su reembolso."
                    : `El pozo de ${formatEth(evento.pozoTotal, 18)} ETH quedará disponible para los ganadores.`}</p>
                </>
              ) : <p>{action.description}</p>}
              {relevantTx && txState.status === "error" && <p className={styles.error} role="alert">{txState.errorMessage}</p>}
              <Button variant={activeReview === "cancelar" ? "danger" : "primary"} onClick={confirmAction} disabled={locked}>
                <Icon name={action.icon} size={17} />
                {relevantTx && pending
                  ? txState.status === "awaiting_signature" ? "Esperando firma…" : txState.status === "validating" ? "Verificando…" : "Confirmando en Anvil…"
                  : "Confirmar en MetaMask"}
              </Button>
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => {
                setReview(null);
                heading.current?.focus({ preventScroll: true });
              }}>Volver a los controles</Button>
            </div>
          ) : (
            <>
              {canBet && (
                <div className={styles.stage}>
                  <p>El encuentro recibe apuestas. Ciérralas cuando tengas el resultado o espera hasta la fecha límite.</p>
                  <Button onClick={() => openReview("cerrar")} disabled={locked}>Cerrar apuestas</Button>
                </div>
              )}

              {canResolve && (
                <div className={styles.stage}>
                  <fieldset className={styles.choices} disabled={locked}>
                    <legend>Opción ganadora</legend>
                    {options.map(option => (
                      <label key={option.num} className={styles.choice}>
                        <input type="radio" name="referee-winner" value={option.num} checked={winner === option.num} onChange={() => setWinner(option.num)} />
                        <TeamIdentity name={option.name} />
                      </label>
                    ))}
                  </fieldset>
                  <Button onClick={() => openReview("resolver")} disabled={locked || !chosen}>Revisar resultado</Button>
                </div>
              )}

              <div className={styles.cancel}>
                <Button variant="ghost" size="sm" onClick={() => openReview("cancelar")} disabled={locked}>Cancelar evento</Button>
              </div>
            </>
          )}
        </>
      )}
    </Card>
  );
}
