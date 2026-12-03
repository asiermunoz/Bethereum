import React from "react";
import { Button } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { formatEth, formatTimestamp, poolSharePercent } from "../../lib/ethereum/format";
import { EventStatus } from "./EventStatus";
import { TeamIdentity } from "./TeamIdentity";
import styles from "./EventsHero.module.css";

export function EventsHero({ event, chainTimestamp, onSelect }) {
  const hasPool = event.pozoTotal > 0n;
  const shareA = poolSharePercent(event.pozoOpcionA, event.pozoTotal);
  const shareB = hasPool ? 100 - shareA : 0;

  return (
    <section aria-labelledby="featured-title" className={styles.hero}>
      <div className={styles.context}>
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>Encuentro destacado</span>
            <h2 id="featured-title">{event.descripcion}</h2>
          </div>
          <EventStatus event={event} chainTimestamp={chainTimestamp} />
        </div>

        <div className={styles.teams}>
          <div className={styles.teamA}>
            <TeamIdentity name={event.opcionA} prominent />
            <strong>{formatEth(event.pozoOpcionA)} ETH</strong>
          </div>
          <span className={styles.vs}>vs.</span>
          <div className={styles.teamB}>
            <TeamIdentity name={event.opcionB} prominent />
            <strong>{formatEth(event.pozoOpcionB)} ETH</strong>
          </div>
        </div>

        <div className={styles.distribution}>
          <div
            className={`${styles.track} ${hasPool ? styles.trackFilled : ""}`}
            style={{ "--share-a": `${shareA}%` }}
            aria-hidden="true"
          ><span /></div>
          <div className={styles.legend}>
            {hasPool ? (
              <>
                <span>{event.opcionA} <strong>{shareA.toFixed(1)} %</strong></span>
                <span>{event.opcionB} <strong>{shareB.toFixed(1)} %</strong></span>
              </>
            ) : <span>Aún no hay ETH en el pozo</span>}
          </div>
        </div>
      </div>

      <div className={styles.ticket}>
        <div className={styles.amount}>
          <span>Pozo total</span>
          <strong>{formatEth(event.pozoTotal)} <small>ETH</small></strong>
        </div>
        <span className={styles.deadline}><Icon name="clock" size={15} /> Cierre {formatTimestamp(event.fechaLimite)}</span>
        <Button variant="accent" onClick={() => onSelect(event.id)}>Ver encuentro</Button>
      </div>
    </section>
  );
}
