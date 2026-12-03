import React, { useMemo, useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { formatEth, formatTimestamp } from "../../lib/ethereum/format";
import { getOtterscanTxUrl } from "../../lib/ethereum/otterscan";
import { useBetHistory } from "./useBetHistory";
import styles from "./BetHistory.module.css";

function betResult(event, option) {
  if (!event) return ["neutral", "Registrada"];
  if (event.estado === 3) return ["warning", "Reembolso"];
  if (event.estado !== 2) return ["neutral", "Pendiente"];
  const winningPool = event.opcionGanadora === 1 ? event.pozoOpcionA : event.pozoOpcionB;
  if (winningPool === 0n) return ["warning", "Reembolso"];
  return option === event.opcionGanadora ? ["success", "Ganadora"] : ["neutral", "Perdedora"];
}

function HistoryRecord({ record, event, claim, onSelectEvent }) {
  const title = event?.descripcion ?? `Evento #${record.eventId}`;
  const team = record.option === 1 ? event?.opcionA : event?.opcionB;
  const [tone, status] = claim
    ? ["success", record.refund ? "Reembolso" : "Premio"]
    : betResult(event, record.option);

  return (
    <li className={styles.row}>
      <span className={styles.rowIcon}><Icon name={claim ? "wallet" : "activity"} size={17} /></span>
      <div className={styles.recordDescription}>
        {event ? (
          <button type="button" className={styles.eventLink} onClick={() => onSelectEvent(record.eventId)}>
            {title}
          </button>
        ) : <strong>{title}</strong>}
        <span>{!claim && team && <>{team} · </>}{record.timestamp ? formatTimestamp(record.timestamp) : `Bloque ${record.blockNumber}`}</span>
      </div>
      <strong className={styles.amount}>{claim ? "+" : ""}{formatEth(record.amount, 18)} ETH</strong>
      <Badge tone={tone}>{status}</Badge>
      <a
        href={getOtterscanTxUrl(record.hash)}
        target="_blank"
        rel="noreferrer"
        className={styles.explorer}
        aria-label={`Ver transacción de ${title} en Otterscan`}
        title="Ver en Otterscan"
      >
        <Icon name="external" size={17} />
      </a>
    </li>
  );
}

export function BetHistory({ events, readContract, readProvider, blockNumber, wallet, onSelectEvent, onGoEvents }) {
  const [tab, setTab] = useState("bets");
  const account = wallet.isWrongNetwork ? null : wallet.account;
  const { history, error, loading, reload } = useBetHistory({ contract: readContract, readProvider, account, blockNumber });
  const eventsById = useMemo(() => new Map(events.map(event => [event.id, event])), [events]);
  const records = history?.[tab] ?? [];

  return (
    <div className={styles.history}>
      <header className={styles.heading}>
        <div>
          <h1>Historial de mis apuestas</h1>
          {account && <p>Actividad de <code title={account}>{wallet.shortAccount}</code></p>}
        </div>
      </header>

      {!wallet.account ? (
        <Card className={styles.empty}>
          <Icon name="wallet" size={25} />
          <h2>Conecta tu billetera</h2>
          <p>Consulta las apuestas y los cobros de tu cuenta de Ethereum local.</p>
          <Button onClick={wallet.connect} disabled={wallet.isConnecting}>Conectar MetaMask</Button>
        </Card>
      ) : wallet.isWrongNetwork ? (
        <Card className={styles.empty}>
          <h2>Selecciona Ethereum local</h2>
          <Button onClick={wallet.switchToLocalNetwork}>Cambiar a red {wallet.expectedChainId}</Button>
        </Card>
      ) : loading ? (
        <Card className={styles.empty} aria-busy="true"><p role="status">Consultando tus transacciones…</p></Card>
      ) : error ? (
        <Alert tone="error" role="alert" title="No pudimos cargar tu historial">
          <div className={styles.retry}>
            <span>Comprueba la conexión con Anvil y vuelve a intentarlo.</span>
            <Button variant="secondary" size="sm" onClick={reload}>Reintentar</Button>
          </div>
        </Alert>
      ) : history && (
        <>
          <dl className={styles.summary}>
            <div><dt>Apuestas registradas</dt><dd>{history.bets.length}</dd></div>
            <div className={styles.staked}><dt>ETH apostado</dt><dd>{formatEth(history.bets.reduce((sum, bet) => sum + bet.amount, 0n), 18)} ETH</dd></div>
            <div className={styles.paid}><dt>ETH cobrado</dt><dd>{formatEth(history.claims.reduce((sum, claim) => sum + claim.amount, 0n), 18)} ETH</dd></div>
          </dl>
          <Card className={styles.activity}>
            <div className={styles.tabs} role="group" aria-label="Tipo de transacción">
              <button type="button" aria-pressed={tab === "bets"} onClick={() => setTab("bets")}>Apuestas</button>
              <button type="button" aria-pressed={tab === "claims"} onClick={() => setTab("claims")}>Cobros</button>
            </div>
            {records.length > 0 ? (
              <ul className={styles.list} key={tab}>
                {records.map(record => (
                  <HistoryRecord key={record.id} record={record} event={eventsById.get(record.eventId)}
                    claim={tab === "claims"} onSelectEvent={onSelectEvent} />
                ))}
              </ul>
            ) : (
              <div className={styles.empty}>
                <h2>{tab === "bets" ? "Tu cuenta aún no tiene apuestas" : "Tu cuenta aún no tiene cobros"}</h2>
                <Button variant="secondary" onClick={onGoEvents}>Ver encuentros</Button>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
