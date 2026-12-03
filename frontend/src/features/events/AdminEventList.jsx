import React, { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { formatEth, formatTimestamp } from "../../lib/ethereum/format";
import { EventSearch } from "./EventSearch";
import { EventStatus, getEventStatus } from "./EventStatus";
import styles from "./AdminPanel.module.css";

const filters = [
  { id: "all", label: "Todos" },
  { id: "open", label: "Abiertos" },
  { id: "waiting", label: "Por resolver" },
  { id: "finished", label: "Finalizados" },
];

function getFilter(event, chainTimestamp) {
  if (event.estado >= 2) return "finished";
  return getEventStatus(event, chainTimestamp)[0] === "success" ? "open" : "waiting";
}

export function AdminEventList({ events, chainTimestamp, onSelectEvent }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const term = query.trim().toLocaleLowerCase("es");

  const filtered = events.filter(event => {
    const matchesFilter = filter === "all" || getFilter(event, chainTimestamp) === filter;
    const matchesQuery = [event.descripcion, event.opcionA, event.opcionB, `#${event.id}`]
      .some(value => value.toLocaleLowerCase("es").includes(term));
    return matchesFilter && matchesQuery;
  });

  return (
    <Card id="admin-events" aria-labelledby="admin-events-title" className={styles.management}>
      <div className={styles.listHeader}>
        <h2 id="admin-events-title">Eventos existentes</h2>
        <span>{filtered.length} de {events.length}</span>
      </div>
      <div className={styles.listControls}>
        <div className={styles.filters} role="group" aria-label="Filtrar eventos del árbitro">
          {filters.map(item => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <div className={styles.listSearch}>
          <EventSearch query={query} onChangeQuery={setQuery} label="Buscar eventos del árbitro" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className={styles.emptyText}>
          {events.length ? "Ningún evento coincide con la búsqueda y el estado elegidos." : "Todavía no hay eventos registrados."}
        </p>
      ) : (
        <ul className={styles.tableList}>
          {filtered.map(event => (
            <li key={event.id} className={styles.eventRow}>
              <div className={styles.eventName}>
                <strong>{event.descripcion}</strong>
                <div className={styles.eventSub}>
                  <span className={styles.eventNumber}>#{event.id}</span>
                  <span><Icon name="clock" size={14} /> {formatTimestamp(event.fechaLimite)}</span>
                  <span className="tabular-nums">Pozo {formatEth(event.pozoTotal)} ETH</span>
                </div>
              </div>
              <EventStatus event={event} chainTimestamp={chainTimestamp} />
              <Button size="sm" variant="secondary" onClick={() => onSelectEvent(event.id)}>
                {event.estado >= 2 ? "Ver detalle" : "Gestionar"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
