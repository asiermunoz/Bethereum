import React from "react";
import { Icon } from "../components/ui/Icon";
import { getEventStatus } from "../features/events/EventStatus";
import { formatEth, shortenHash } from "../lib/ethereum/format";
import { getOtterscanTxUrl } from "../lib/ethereum/otterscan";
import styles from "./DashboardAside.module.css";

export function DashboardAside({ events, chainTimestamp, loading, recentTxs, expanded }) {
  const open = events.filter(event => getEventStatus(event, chainTimestamp)[0] === "success");
  const finished = events.filter(event => event.estado === 2 || event.estado === 3).length;
  const activePool = open.reduce((sum, event) => sum + event.pozoTotal, 0n);
  const totalStaked = events.reduce((sum, event) => sum + event.pozoTotal, 0n);

  return (
    <aside aria-label="Resumen y actividad" className={`${styles.aside} ${expanded ? styles.expanded : ""}`}>
      <section className={`${styles.panel} ${styles.overview}`} aria-labelledby="overview-title">
        <h2 id="overview-title"><Icon name="stack" size={17} /> Resumen</h2>
        <div className={styles.pool}>
          <span>Pozo en eventos abiertos</span>
          <strong>{loading ? "—" : `${formatEth(activePool)} ETH`}</strong>
        </div>
        <dl className={styles.stats}>
          <div><dt>Abiertos</dt><dd>{loading ? "—" : open.length}</dd></div>
          <div><dt>Finalizados</dt><dd>{loading ? "—" : finished}</dd></div>
        </dl>
        <div className={styles.volume}>
          <span>Total apostado</span>
          <strong>{loading ? "—" : `${formatEth(totalStaked)} ETH`}</strong>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="activity-title">
        <h2 id="activity-title"><Icon name="activity" size={17} /> Actividad de la sesión</h2>
        {recentTxs.length ? (
          <ul className={styles.transactions}>
            {recentTxs.slice(0, 5).map(tx => (
              <li key={tx.hash}>
                <span className={styles.confirmed}><Icon name="check" size={15} /></span>
                <div>
                  <span className={styles.transactionLabel}>{tx.label}</span>
                  <a href={getOtterscanTxUrl(tx.hash)} target="_blank" rel="noreferrer" className="mono">
                    {shortenHash(tx.hash)} <Icon name="external" size={12} />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.hint}>Aquí se muestran las transacciones que confirmes durante esta sesión.</p>
        )}
      </section>

    </aside>
  );
}
