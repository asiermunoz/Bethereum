import React from "react";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EventCard } from "./EventCard";
import styles from "./EventList.module.css";

export function EventList({
  eventos,
  chainTimestamp,
  loading,
  error,
  onRefresh,
  onSelectEvent,
  isArbitro,
  onGoAdmin,
}) {
  if (loading) {
    return (
      <Card>
        <p className={styles.statusText}>Cargando eventos desde la blockchain local...</p>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert tone="error" role="alert" title="Error al consultar eventos">
        <div className={styles.errorRow}>
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={onRefresh}>
            Reintentar
          </Button>
        </div>
      </Alert>
    );
  }

  if (eventos.length === 0) {
    return (
      <Card className={styles.emptyCard}>
        <h2 className={styles.emptyTitle}>No hay eventos registrados</h2>
        <p className={styles.statusText}>
          Aún no se han creado encuentros deportivos en el contrato inteligente.
        </p>
        {isArbitro && (
          <div>
            <Button onClick={onGoAdmin}>Crear primer evento</Button>
          </div>
        )}
      </Card>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <h2 className={styles.heading}>Eventos deportivos ({eventos.length})</h2>
        <Button size="sm" variant="secondary" onClick={onRefresh}>
          Actualizar pozos
        </Button>
      </div>
      <div className={styles.grid}>
        {eventos.map((ev) => (
          <EventCard key={ev.id} evento={ev} chainTimestamp={chainTimestamp} onSelect={onSelectEvent} />
        ))}
      </div>
    </div>
  );
}
