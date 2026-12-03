import React, { useRef, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { formatEth, formatTimestamp, isDeadlinePassed, poolSharePercent } from "../../lib/ethereum/format";
import { EventBetTicket } from "./EventBetTicket";
import { EventClaimCard } from "./EventClaimCard";
import { EventMarketLive } from "./EventMarketLive";
import { EventRefereePanel } from "./EventRefereePanel";
import { EventStatus } from "./EventStatus";
import { TeamIdentity } from "./TeamIdentity";
import styles from "./EventDetail.module.css";

export function EventDetail({
  evento,
  chainTimestamp,
  readContract,
  readProvider,
  blockNumber,
  userEventState,
  loadingUserState,
  userStateError,
  onRefreshUser,
  wallet,
  txState,
  isTxPending,
  onBack,
  backLabel,
  onBet,
  onCloseBetting,
  onResolve,
  onCancel,
  onClaim,
}) {
  const [selectedOption, setSelectedOption] = useState(1);
  const actionsRef = useRef(null);

  if (!evento) {
    return (
      <Card>
        <p>El evento seleccionado no se encuentra disponible.</p>
        <Button variant="secondary" onClick={onBack}>{backLabel}</Button>
      </Card>
    );
  }

  const deadlinePassed = isDeadlinePassed(evento.fechaLimite, chainTimestamp);
  const canBet = evento.estado === 0 && !deadlinePassed;
  const canResolve = evento.estado === 1 || (evento.estado === 0 && deadlinePassed);
  const isFinal = evento.estado === 2 || evento.estado === 3;
  const { apuestaA, apuestaB, reclamo } = userEventState;
  const options = [
    { num: 1, name: evento.opcionA, pool: evento.pozoOpcionA, userBet: apuestaA },
    { num: 2, name: evento.opcionB, pool: evento.pozoOpcionB, userBet: apuestaB },
  ];
  const showActions = canBet || isFinal || wallet.isArbitro;

  return (
    <div className={styles.wrapper}>
      <section className={styles.fixture} aria-labelledby="event-title">
        <header className={styles.fixtureHeader}>
          <div className={styles.fixtureName}>
            <button type="button" className={styles.back} aria-label={backLabel} title={backLabel} onClick={onBack}>
              <Icon name="back" size={18} />
            </button>
            <h1 id="event-title">{evento.descripcion}</h1>
            <EventStatus event={evento} chainTimestamp={chainTimestamp} />
          </div>
          <div className={styles.fixtureMeta}>
            <span>Evento #{evento.id}</span>
            <span className={styles.deadline}>
              <Icon name="clock" size={15} />
              <time dateTime={new Date(evento.fechaLimite * 1000).toISOString()}>Cierre {formatTimestamp(evento.fechaLimite)}</time>
            </span>
            {showActions && (
              <Button size="sm" variant="ghost" className={styles.jump} onClick={() => actionsRef.current?.focus()}>
                {wallet.isArbitro ? "Gestionar" : canBet ? "Ir a apostar" : "Consultar cobro"}
              </Button>
            )}
          </div>
        </header>

        <fieldset className={styles.lineup} disabled={isTxPending}>
          <legend className="sr-only">{canBet ? "Equipo al que quieres apostar" : "Pozos por equipo"}</legend>
          <div className={styles.total}>
            <span>Pozo total</span>
            <strong className="tabular-nums">{formatEth(evento.pozoTotal, 18)}</strong>
            <small>ETH</small>
          </div>

          {options.map(option => {
            const side = option.num === 1 ? "A" : "B";
            const selected = canBet && selectedOption === option.num;
            const winner = evento.estado === 2 && evento.opcionGanadora === option.num;
            const percent = poolSharePercent(option.pool, evento.pozoTotal);
            const OptionCard = canBet ? "label" : "div";

            return (
              <OptionCard key={option.num} className={`${styles.team} ${side === "A" ? styles.teamA : styles.teamB} ${selected ? styles.selected : ""} ${canBet ? styles.selectable : ""}`}>
                {canBet && (
                  <input
                    type="radio"
                    className="sr-only"
                    name="bet-option"
                    value={option.num}
                    aria-label={option.name}
                    checked={selected}
                    onChange={() => setSelectedOption(option.num)}
                  />
                )}
                <div className={styles.teamName}>
                  <TeamIdentity name={option.name} prominent />
                  {canBet && <span className={styles.radio} aria-hidden="true" />}
                  {winner && <span className={styles.winner}><Badge tone="success">Ganadora</Badge></span>}
                </div>
                <div className={styles.teamPool}>
                  <strong className="tabular-nums">{formatEth(option.pool, 18)} <small>ETH</small></strong>
                  <span>{percent.toLocaleString("es-ES")}% del pozo</span>
                </div>
                <div className={styles.meter} aria-hidden="true"><span style={{ width: `${percent}%` }} /></div>
                {wallet.account && !loadingUserState && !userStateError && (
                  <p className={styles.userBet}>Tu apuesta <strong className="tabular-nums">{formatEth(option.userBet, 18)} ETH</strong></p>
                )}
              </OptionCard>
            );
          })}
        </fieldset>
      </section>

      <div className={`${styles.mainGrid} ${showActions ? styles.withActions : ""}`}>
        <EventMarketLive evento={evento} live={canBet} readContract={readContract} readProvider={readProvider} blockNumber={blockNumber} />
        {showActions && (
          <aside className={styles.actions} aria-label="Operaciones del encuentro" ref={actionsRef} tabIndex={-1}>
            {wallet.isArbitro && (
              <EventRefereePanel
                key={wallet.account}
                evento={evento}
                options={options}
                canBet={canBet}
                canResolve={canResolve}
                isFinal={isFinal}
                wallet={wallet}
                txState={txState}
                pending={isTxPending}
                onClose={onCloseBetting}
                onResolve={onResolve}
                onCancel={onCancel}
              />
            )}
            {canBet && (
              <EventBetTicket
                evento={evento}
                option={options[selectedOption - 1]}
                wallet={wallet}
                txState={txState}
                pending={isTxPending}
                onBet={onBet}
              />
            )}
            {isFinal && (
              <EventClaimCard
                eventId={evento.id}
                claim={reclamo}
                hasBet={apuestaA + apuestaB > 0n}
                loading={loadingUserState}
                error={userStateError}
                wallet={wallet}
                pending={isTxPending}
                onRefresh={onRefreshUser}
                onClaim={onClaim}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
