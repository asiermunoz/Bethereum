import React, { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { formatEth, formatTimestamp, shortenAddress, shortenHash } from "../../lib/ethereum/format";
import { getOtterscanTxUrl } from "../../lib/ethereum/otterscan";
import styles from "./EventMarketLive.module.css";

const PAGE_SIZE = 40;
const hourFormat = new Intl.DateTimeFormat("es-ES", { timeStyle: "medium", hour12: false });
const dayFormat = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" });

export function EventBetTape({ bets, evento, live, failed, selected, onSelect }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const recent = bets?.slice(-limit).reverse() ?? [];
  const count = bets?.length ?? 0;

  return (
    <section className={`${styles.panel} ${styles.activity}`} aria-labelledby="event-activity-title">
      <header className={styles.panelHeader}>
        <h2 id="event-activity-title">Apuestas confirmadas</h2>
        {bets && <span className={styles.count} aria-live="polite">{count} {count === 1 ? "operación" : "operaciones"}</span>}
      </header>
      <div className={styles.tapeScroll} tabIndex={0} role="region" aria-label="Tabla de apuestas">
        <table className={styles.tape}>
          <thead>
            <tr>
              <th scope="col" aria-sort="descending">Hora</th>
              <th scope="col">Equipo</th>
              <th scope="col" className={styles.amount}>Importe</th>
              <th scope="col" className={styles.walletColumn}>Billetera</th>
              <th scope="col" className={styles.blockColumn}>Bloque</th>
              <th scope="col" className={styles.transaction}><span className={styles.txLabel}>Transacción</span><span className={styles.txShort}>Tx</span></th>
            </tr>
          </thead>
          <tbody>
            {recent.map((bet, index) => {
              const point = count - index;
              const a = bet.option === 1;
              const team = a ? evento.opcionA : evento.opcionB;
              const amount = `+${formatEth(bet.amount, 18)} ETH`;
              const date = bet.timestamp ? new Date(bet.timestamp * 1000) : null;
              const moment = formatTimestamp(bet.timestamp);
              return (
                <tr key={bet.id} data-selected={selected === point || undefined} className={live && index === 0 ? styles.latest : undefined}>
                  <td className={styles.stamp}>
                    <button type="button" aria-pressed={selected === point} title={moment} onClick={() => onSelect(point)}>
                      <time dateTime={date?.toISOString()}>{date ? hourFormat.format(date) : "—"}</time>
                      {date && <span className={styles.day}>{dayFormat.format(date)}</span>}
                      <span className="sr-only">, ver apuesta {point} en el gráfico</span>
                    </button>
                  </td>
                  <td className={a ? styles.seriesA : styles.seriesB}>
                    <span className={styles.teamCell} title={team}><i aria-hidden="true" /><span>{team}</span></span>
                  </td>
                  <td className={`${styles.amount} ${a ? styles.seriesA : styles.seriesB}`}><span title={amount}>{amount}</span></td>
                  <td className={styles.walletColumn}><code title={bet.bettor}>{shortenAddress(bet.bettor)}</code></td>
                  <td className={styles.blockColumn}>#{bet.blockNumber}</td>
                  <td className={styles.transaction}>
                    <a href={getOtterscanTxUrl(bet.hash)} target="_blank" rel="noreferrer" aria-label={`Ver apuesta en Otterscan, bloque ${bet.blockNumber}`} title={bet.hash}>
                      <code>{shortenHash(bet.hash)}</code><Icon name="external" size={14} />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {count === 0 && <p className={styles.emptyFeed} role="status">{bets ? "Todavía no hay apuestas registradas." : failed ? "Actividad no disponible." : "Cargando actividad…"}</p>}
        {count > limit && (
          <Button size="sm" variant="ghost" className={styles.more} onClick={() => setLimit(value => value + PAGE_SIZE)}>
            Ver apuestas anteriores
          </Button>
        )}
      </div>
    </section>
  );
}
