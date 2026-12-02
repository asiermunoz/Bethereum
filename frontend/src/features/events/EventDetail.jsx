import React, { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import {
  ESTADO_EVENTO,
  formatEth,
  formatTimestamp,
  isDeadlinePassed,
} from "../../lib/ethereum/format";
import styles from "./EventDetail.module.css";

const TONE_BY_ESTADO = {
  0: "success",
  1: "warning",
  2: "info",
  3: "error",
};

function calcPercentage(part, total) {
  if (!total || total === 0n) return "0%";
  const pct = Number((part * 1000n) / total) / 10;
  return `${pct.toFixed(1)}%`;
}

export function EventDetail({
  evento,
  chainTimestamp,
  userEventState,
  loadingUserState,
  wallet,
  txState,
  isTxPending,
  onBack,
  onBet,
  onCloseBetting,
  onResolve,
  onCancel,
  onClaim,
}) {
  const [selectedOption, setSelectedOption] = useState(1);
  const [amountInput, setAmountInput] = useState("");
  const [amountError, setAmountError] = useState(null);
  const [winningOption, setWinningOption] = useState(1);

  if (!evento) {
    return (
      <Card>
        <p>El evento seleccionado no se encuentra disponible.</p>
        <Button variant="secondary" onClick={onBack}>
          Volver a eventos
        </Button>
      </Card>
    );
  }

  const deadlinePassed = isDeadlinePassed(evento.fechaLimite, chainTimestamp);
  const isOpen = evento.estado === 0;
  const isClosed = evento.estado === 1;
  const isResolved = evento.estado === 2;
  const isCancelled = evento.estado === 3;
  const canBetNow = isOpen && !deadlinePassed;
  const canResolveNow = isClosed || (isOpen && deadlinePassed);
  const canCancelNow = isOpen || isClosed;

  const { apuestaA, apuestaB, reclamo } = userEventState;
  const totalUserBet = apuestaA + apuestaB;

  let betDisabledReason = null;
  if (!wallet.account) {
    betDisabledReason = "Conecta tu billetera MetaMask para apostar.";
  } else if (wallet.isWrongNetwork) {
    betDisabledReason = `Cambia MetaMask a la red local (Chain ID ${wallet.expectedChainId}) para firmar.`;
  } else if (!isOpen) {
    betDisabledReason = `Este evento está ${ESTADO_EVENTO[evento.estado].toLowerCase()} y no acepta nuevas apuestas.`;
  } else if (deadlinePassed) {
    betDisabledReason = "El plazo para apostar ya ha vencido.";
  }

  const handleBetSubmit = async (e) => {
    e.preventDefault();
    setAmountError(null);

    const normalized = amountInput.trim().replace(",", ".");
    const numeric = Number(normalized);
    if (!normalized || !Number.isFinite(numeric) || numeric <= 0) {
      setAmountError("Ingresa un monto válido en ETH mayor que 0.");
      return;
    }

    const ok = await onBet({
      idEvento: evento.id,
      opcion: selectedOption,
      montoEth: normalized,
    });
    if (ok) {
      setAmountInput("");
    }
  };

  const isBettingPending = isTxPending && txState.actionKey === `apostar-${evento.id}`;
  const isClaimPending = isTxPending && txState.actionKey === `reclamar-${evento.id}`;
  const isAdminPending =
    isTxPending &&
    (txState.actionKey === `cerrar-${evento.id}` ||
      txState.actionKey === `resolver-${evento.id}` ||
      txState.actionKey === `cancelar-${evento.id}`);

  const eventSpecificError =
    txState.status === "error" && txState.actionKey?.endsWith(`-${evento.id}`)
      ? txState.errorMessage
      : null;

  return (
    <div className={styles.wrapper}>
      <div>
        <Button size="sm" variant="ghost" onClick={onBack}>
          ← Volver a eventos
        </Button>
      </div>

      <Card className={styles.summaryCard}>
        <div className={styles.header}>
          <div>
            <span className={styles.eventId}>Evento #{evento.id}</span>
            <h2 className={styles.title}>{evento.descripcion}</h2>
          </div>
          <Badge tone={TONE_BY_ESTADO[evento.estado] || "neutral"}>
            {isOpen && deadlinePassed ? "ABIERTO (Plazo vencido)" : ESTADO_EVENTO[evento.estado]}
          </Badge>
        </div>

        <dl className={styles.stats}>
          <div className={styles.statBox}>
            <dt>Pozo total acumulado</dt>
            <dd className="tabular-nums">{formatEth(evento.pozoTotal)} ETH</dd>
          </div>
          <div className={styles.statBox}>
            <dt>Fecha límite de cierre</dt>
            <dd>{formatTimestamp(evento.fechaLimite)}</dd>
          </div>
          <div className={styles.statBox}>
            <dt>Opción ganadora</dt>
            <dd>
              {isResolved
                ? evento.opcionGanadora === 1
                  ? evento.opcionA
                  : evento.opcionB
                : "Sin definir"}
            </dd>
          </div>
        </dl>
      </Card>

      <div className={styles.optionsAndBet}>
        <div className={styles.optionsGrid} role="radiogroup" aria-label="Opciones del evento">
          {[
            {
              num: 1,
              label: "Opción A",
              name: evento.opcionA,
              pozo: evento.pozoOpcionA,
              userBet: apuestaA,
            },
            {
              num: 2,
              label: "Opción B",
              name: evento.opcionB,
              pozo: evento.pozoOpcionB,
              userBet: apuestaB,
            },
          ].map((opt) => {
            const isSelected = selectedOption === opt.num;
            const isWinner = isResolved && evento.opcionGanadora === opt.num;

            return (
              <button
                key={opt.num}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelectedOption(opt.num)}
                className={`${styles.optionCard} ${isSelected ? styles.optionSelected : ""}`}
              >
                <div className={styles.optionHeader}>
                  <span className={styles.optionTag}>{opt.label}</span>
                  {isWinner && <Badge tone="success">Ganadora</Badge>}
                </div>
                <strong className={styles.optionName}>{opt.name}</strong>
                <div className={styles.optionPool}>
                  <span className="tabular-nums">{formatEth(opt.pozo)} ETH</span>
                  <span className={styles.optionPct}>
                    {calcPercentage(opt.pozo, evento.pozoTotal)} del pozo
                  </span>
                </div>
                <div className={styles.userBetLine}>
                  <span>Tu apuesta: </span>
                  <strong className="tabular-nums">
                    {wallet.account ? `${formatEth(opt.userBet)} ETH` : "Conecta billetera"}
                  </strong>
                </div>
              </button>
            );
          })}
        </div>

        <Card raised className={styles.betCard}>
          <h3 className={styles.sectionTitle}>Registrar apuesta</h3>
          <p className={styles.sectionHint}>
            Opción seleccionada:{" "}
            <strong>{selectedOption === 1 ? evento.opcionA : evento.opcionB}</strong>
          </p>

          <form onSubmit={handleBetSubmit} className={styles.betForm} noValidate>
            <Field
              id="bet-amount"
              label="Monto en ETH"
              hint="El ETH quedará custodiado en el Smart Contract bajo modelo Parimutuel."
              error={amountError}
            >
              <input
                id="bet-amount"
                type="number"
                step="any"
                min="0"
                placeholder="0.5"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                disabled={!canBetNow || !wallet.account || wallet.isWrongNetwork || isTxPending}
              />
            </Field>

            {betDisabledReason && <p className={styles.disabledHint}>{betDisabledReason}</p>}

            <Button
              type="submit"
              disabled={!canBetNow || !wallet.account || wallet.isWrongNetwork || isTxPending}
            >
              {isBettingPending
                ? txState.status === "awaiting_signature"
                  ? "Esperando firma..."
                  : "Confirmando apuesta..."
                : "Apostar"}
            </Button>
          </form>
        </Card>
      </div>

      {eventSpecificError && (
        <Alert tone="error" role="alert" title="Operación rechazada">
          {eventSpecificError}
        </Alert>
      )}

      <Card className={styles.claimCard}>
        <div className={styles.claimHeader}>
          <div>
            <h3 className={styles.sectionTitle}>Estado de cobro y premios</h3>
            {!wallet.account ? (
              <p className={styles.sectionHint}>
                Conecta tu billetera MetaMask para consultar tu cobro disponible en este evento.
              </p>
            ) : loadingUserState ? (
              <p className={styles.sectionHint}>Consultando estado de cobro...</p>
            ) : reclamo.yaCobrado ? (
              <p className={styles.sectionHint}>
                Tu billetera ya retiró su importe correspondiente en este evento.
              </p>
            ) : reclamo.disponible ? (
              <p className={styles.sectionHint}>
                Tienes un{" "}
                <strong>{reclamo.esReembolso ? "reembolso del 100 %" : "premio Parimutuel"}</strong>{" "}
                disponible de <strong className="tabular-nums">{formatEth(reclamo.monto)} ETH</strong>.
              </p>
            ) : isOpen || isClosed ? (
              <p className={styles.sectionHint}>
                El retiro se habilitará cuando el árbitro resuelva o cancele el evento.
              </p>
            ) : totalUserBet === 0n ? (
              <p className={styles.sectionHint}>
                No registras apuestas con esta billetera en el evento.
              </p>
            ) : (
              <p className={styles.sectionHint}>
                No tienes importe por cobrar porque apostaste únicamente a la opción perdedora.
              </p>
            )}
          </div>

          {wallet.account && (
            <div className={styles.claimAction}>
              {reclamo.yaCobrado ? (
                <Badge tone="info">Ya cobrado</Badge>
              ) : reclamo.disponible ? (
                <Button
                  onClick={() => onClaim(evento.id)}
                  disabled={wallet.isWrongNetwork || isTxPending}
                >
                  {isClaimPending
                    ? txState.status === "awaiting_signature"
                      ? "Esperando firma..."
                      : "Transfiriendo ETH..."
                    : `Reclamar ${formatEth(reclamo.monto)} ETH`}
                </Button>
              ) : (
                <Badge tone="neutral">Sin cobro disponible</Badge>
              )}
            </div>
          )}
        </div>
      </Card>

      {wallet.isArbitro && (
        <Card raised className={styles.adminCard}>
          <h3 className={styles.sectionTitle}>Controles del Árbitro</h3>

          {!isResolved && !isCancelled ? (
            <div className={styles.adminGrid}>
              {isOpen && (
                <div className={styles.adminBlock}>
                  <h4>1. Cerrar recepción de apuestas</h4>
                  <p className={styles.sectionHint}>
                    Detiene manualmente nuevas apuestas para habilitar la resolución inmediata.
                  </p>
                  <Button
                    variant="secondary"
                    disabled={wallet.isWrongNetwork || isTxPending}
                    onClick={() => onCloseBetting(evento.id)}
                  >
                    {isAdminPending && txState.actionKey === `cerrar-${evento.id}`
                      ? "Cerrando apuestas..."
                      : "Cerrar apuestas"}
                  </Button>
                </div>
              )}

              <div className={styles.adminBlock}>
                <h4>{isOpen ? "2. Resolver resultado" : "Resolver resultado"}</h4>
                <p className={styles.sectionHint}>
                  {canResolveNow
                    ? "Selecciona la opción ganadora definitiva."
                    : "Primero cierra las apuestas o espera a que venza la fecha límite."}
                </p>
                <div className={styles.resolveRow}>
                  <select
                    aria-label="Opción ganadora"
                    value={winningOption}
                    onChange={(e) => setWinningOption(Number(e.target.value))}
                    disabled={!canResolveNow || wallet.isWrongNetwork || isTxPending}
                    className={styles.select}
                  >
                    <option value={1}>Opción A: {evento.opcionA}</option>
                    <option value={2}>Opción B: {evento.opcionB}</option>
                  </select>
                  <Button
                    disabled={!canResolveNow || wallet.isWrongNetwork || isTxPending}
                    onClick={() => onResolve({ idEvento: evento.id, opcionGanadora: winningOption })}
                  >
                    {isAdminPending && txState.actionKey === `resolver-${evento.id}`
                      ? "Resolviendo..."
                      : "Resolver evento"}
                  </Button>
                </div>
              </div>

              {canCancelNow && (
                <div className={styles.adminBlock}>
                  <h4>Cancelar evento</h4>
                  <p className={styles.sectionHint}>
                    Habilita el reembolso del 100 % para todos los apostadores.
                  </p>
                  <Button
                    variant="danger"
                    disabled={wallet.isWrongNetwork || isTxPending}
                    onClick={() => onCancel(evento.id)}
                  >
                    {isAdminPending && txState.actionKey === `cancelar-${evento.id}`
                      ? "Cancelando..."
                      : "Cancelar evento"}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <p className={styles.sectionHint}>
              Este evento ya alcanzó un estado final ({ESTADO_EVENTO[evento.estado]}).
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
