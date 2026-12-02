import React from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ESTADO_EVENTO, formatEth, formatTimestamp, isDeadlinePassed } from "../../lib/ethereum/format";
import styles from "./EventCard.module.css";

const TONE_BY_ESTADO = {
  0: "success",
  1: "warning",
  2: "info",
  3: "error",
};

export function EventCard({ evento, chainTimestamp, onSelect }) {
  const estadoTexto = ESTADO_EVENTO[evento.estado] || "DESCONOCIDO";
  const vencido = evento.estado === 0 && isDeadlinePassed(evento.fechaLimite, chainTimestamp);

  return (
    <Card className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>{evento.descripcion}</h3>
        <Badge tone={TONE_BY_ESTADO[evento.estado] || "neutral"}>
          {vencido ? "ABIERTO (Vencido)" : estadoTexto}
        </Badge>
      </div>

      <dl className={styles.meta}>
        <div className={styles.metaRow}>
          <dt>Fecha límite</dt>
          <dd>{formatTimestamp(evento.fechaLimite)}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt>Pozo total</dt>
          <dd className="tabular-nums">{formatEth(evento.pozoTotal)} ETH</dd>
        </div>
      </dl>

      <div className={styles.optionsPreview}>
        <span>{evento.opcionA}</span>
        <span className={styles.vs}>vs</span>
        <span>{evento.opcionB}</span>
      </div>

      <div className={styles.footer}>
        <Button variant="secondary" onClick={() => onSelect(evento.id)}>
          Ver detalle
        </Button>
      </div>
    </Card>
  );
}
