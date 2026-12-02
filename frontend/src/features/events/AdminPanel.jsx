import React, { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { ESTADO_EVENTO, formatEth, formatTimestamp } from "../../lib/ethereum/format";
import styles from "./AdminPanel.module.css";

function defaultDeadlineValue(baseTimestamp) {
  const baseSec = Math.max(Math.floor(Date.now() / 1000), Number(baseTimestamp || 0));
  const date = new Date((baseSec + 60 * 60) * 1000);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

export function AdminPanel({
  wallet,
  eventos,
  chainTimestamp,
  txState,
  isTxPending,
  onCreateEvent,
  onSelectEvent,
}) {
  const [descripcion, setDescripcion] = useState("");
  const [opcionA, setOpcionA] = useState("");
  const [opcionB, setOpcionB] = useState("");
  const [fechaLocal, setFechaLocal] = useState(() => defaultDeadlineValue(chainTimestamp));
  const [formError, setFormError] = useState(null);

  if (!wallet.isArbitro) {
    return (
      <Alert tone="warning" title="Acceso restringido al Árbitro">
        Conecta la cuenta del árbitro (Cuenta #0 de Anvil) en MetaMask para crear y administrar eventos.
      </Alert>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!descripcion.trim() || !opcionA.trim() || !opcionB.trim()) {
      setFormError("Completa la descripción y los nombres de ambas opciones.");
      return;
    }

    const parsedMs = Date.parse(fechaLocal);
    if (!Number.isFinite(parsedMs)) {
      setFormError("Selecciona una fecha límite válida.");
      return;
    }

    const fechaLimiteUnix = Math.floor(parsedMs / 1000);
    const currentRef = Math.max(Math.floor(Date.now() / 1000), Number(chainTimestamp || 0));
    if (fechaLimiteUnix <= currentRef) {
      setFormError("La fecha límite debe ser futura.");
      return;
    }

    const ok = await onCreateEvent({
      descripcion,
      opcionA,
      opcionB,
      fechaLimiteUnix,
    });

    if (ok) {
      setDescripcion("");
      setOpcionA("");
      setOpcionB("");
      setFechaLocal(defaultDeadlineValue(chainTimestamp));
    }
  };

  const isCreating = isTxPending && txState.actionKey === "crearEvento";

  return (
    <div className={styles.wrapper}>
      <Card>
        <h2 className={styles.title}>Crear nuevo evento deportivo</h2>
        <p className={styles.subtitle}>
          El evento se registrará en estado ABIERTO en el Smart Contract con custodia Parimutuel.
        </p>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <Field id="event-desc" label="Descripción del encuentro">
            <input
              id="event-desc"
              type="text"
              placeholder="Ej. Real Madrid vs FC Barcelona"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              disabled={wallet.isWrongNetwork || isTxPending}
            />
          </Field>

          <div className={styles.twoCols}>
            <Field id="event-opt-a" label="Opción A">
              <input
                id="event-opt-a"
                type="text"
                placeholder="Ej. Real Madrid"
                value={opcionA}
                onChange={(e) => setOpcionA(e.target.value)}
                disabled={wallet.isWrongNetwork || isTxPending}
              />
            </Field>

            <Field id="event-opt-b" label="Opción B">
              <input
                id="event-opt-b"
                type="text"
                placeholder="Ej. FC Barcelona"
                value={opcionB}
                onChange={(e) => setOpcionB(e.target.value)}
                disabled={wallet.isWrongNetwork || isTxPending}
              />
            </Field>
          </div>

          <Field
            id="event-deadline"
            label="Fecha límite para apostar"
            hint="Debe ser posterior al timestamp actual del nodo Anvil."
          >
            <input
              id="event-deadline"
              type="datetime-local"
              value={fechaLocal}
              onChange={(e) => setFechaLocal(e.target.value)}
              disabled={wallet.isWrongNetwork || isTxPending}
            />
          </Field>

          {formError && (
            <Alert tone="error" role="alert">
              {formError}
            </Alert>
          )}

          {txState.status === "error" && txState.actionKey === "crearEvento" && (
            <Alert tone="error" role="alert" title="No se pudo crear el evento">
              {txState.errorMessage}
            </Alert>
          )}

          <div className={styles.actions}>
            <Button type="submit" disabled={wallet.isWrongNetwork || isTxPending}>
              {isCreating
                ? txState.status === "awaiting_signature"
                  ? "Esperando firma..."
                  : "Confirmando creación..."
                : "Crear evento"}
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h3 className={styles.listTitle}>Eventos existentes ({eventos.length})</h3>
        {eventos.length === 0 ? (
          <p className={styles.subtitle}>Todavía no has creado eventos.</p>
        ) : (
          <div className={styles.tableList}>
            {eventos.map((ev) => (
              <div key={ev.id} className={styles.eventRow}>
                <div>
                  <strong>
                    #{ev.id} · {ev.descripcion}
                  </strong>
                  <div className={styles.eventSub}>
                    <span>Cierre: {formatTimestamp(ev.fechaLimite)}</span>
                    <span className="tabular-nums">Pozo: {formatEth(ev.pozoTotal)} ETH</span>
                  </div>
                </div>
                <div className={styles.rowRight}>
                  <Badge
                    tone={
                      ev.estado === 0
                        ? "success"
                        : ev.estado === 1
                          ? "warning"
                          : ev.estado === 2
                            ? "info"
                            : "error"
                    }
                  >
                    {ESTADO_EVENTO[ev.estado]}
                  </Badge>
                  <Button size="sm" variant="secondary" onClick={() => onSelectEvent(ev.id)}>
                    Gestionar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
