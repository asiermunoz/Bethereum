import React from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { formatEth, formatTimestamp } from "../../lib/ethereum/format";
import { EventStatus } from "./EventStatus";
import { TeamIdentity } from "./TeamIdentity";
import styles from "./EventCard.module.css";

function TeamRow({ name, amount, winner }) {
  return (
    <div className={`${styles.team} ${winner ? styles.winner : ""}`}>
      <TeamIdentity name={name} stacked />
      <span className={styles.teamAmount} aria-label={`Pozo: ${formatEth(amount)} ETH`}>
        {formatEth(amount)} <span>ETH</span>
      </span>
      {winner && <span className={styles.winnerLabel}>Ganadora</span>}
    </div>
  );
}

export function EventCard({ evento, chainTimestamp, onSelect, preview = false }) {
  return (
    <Card className={`${styles.card} ${preview ? styles.preview : ""}`}>
      <div className={styles.header}>
        <h3 className={styles.title}>{evento.descripcion}</h3>
        {preview ? <Badge>Borrador</Badge> : <EventStatus event={evento} chainTimestamp={chainTimestamp} />}
      </div>

      <div className={styles.teams} aria-label="Opciones y pozos">
        <TeamRow name={evento.opcionA} amount={evento.pozoOpcionA} winner={evento.opcionGanadora === 1} />
        <span className={styles.versus}>vs.</span>
        <TeamRow name={evento.opcionB} amount={evento.pozoOpcionB} winner={evento.opcionGanadora === 2} />
      </div>

      <p className={styles.deadline}>
        <Icon name="clock" size={15} />
        Cierre: {formatTimestamp(evento.fechaLimite)}
      </p>

      <div className={styles.footer}>
        <div className={styles.total}>
          <span>Pozo total</span>
          <strong>{formatEth(evento.pozoTotal)} <small>ETH</small></strong>
        </div>
        {!preview && (
          <Button variant="secondary" size="sm" onClick={() => onSelect(evento.id)}>
            Ver detalle <Icon name="arrow" size={16} />
          </Button>
        )}
      </div>
    </Card>
  );
}
