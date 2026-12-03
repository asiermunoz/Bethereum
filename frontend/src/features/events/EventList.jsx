import React from "react";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { EventCard } from "./EventCard";
import { EventSearch } from "./EventSearch";
import { EventsHero } from "./EventsHero";
import { getEventStatus } from "./EventStatus";
import styles from "./EventList.module.css";

const filters = [
  { id: "all", label: "Todos" },
  { id: "open", label: "Abiertos" },
  { id: "finished", label: "Finalizados" },
];

export function EventList({
  eventos,
  chainTimestamp,
  loading,
  refreshing,
  error,
  onRefresh,
  onSelectEvent,
  isArbitro,
  onGoAdmin,
  listing,
  onChangeListing,
}) {
  const { query, filter } = listing;
  const search = query.trim().toLocaleLowerCase("es");
  const featuredEvent = eventos.find(event => getEventStatus(event, chainTimestamp)[0] === "success") ?? eventos[0];
  const visibleEvents = eventos.filter(event => {
    const matchesSearch = !search || [event.descripcion, event.opcionA, event.opcionB]
      .some(value => value.toLocaleLowerCase("es").includes(search));
    const matchesFilter = filter === "all"
      || (filter === "open" && getEventStatus(event, chainTimestamp)[0] === "success")
      || (filter === "finished" && (event.estado === 2 || event.estado === 3));
    return matchesSearch && matchesFilter;
  });

  return (
    <div className={styles.wrapper}>
      <h1 className={styles.pageTitle}>Encuentros deportivos</h1>
      {featuredEvent && (
        <EventsHero event={featuredEvent} chainTimestamp={chainTimestamp} onSelect={onSelectEvent} />
      )}

      <section aria-labelledby="event-list-title" className={styles.listSection}>
        <div className={styles.toolbar}>
          <h2 id="event-list-title" className={styles.heading}>Todos los encuentros</h2>
          <div className={styles.filters} role="group" aria-label="Filtrar por estado">
            {filters.map(item => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => onChangeListing({ query, filter: item.id })}
              >
                {item.label}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" disabled={refreshing || loading} onClick={onRefresh}>
            <Icon name="refresh" size={16} className={refreshing ? styles.spinning : undefined} />
            {refreshing ? "Actualizando…" : "Actualizar"}
          </Button>
        </div>

        <div className={styles.mobileSearch}>
          <EventSearch query={query} onChangeQuery={next => onChangeListing({ query: next, filter })} />
        </div>

        {error && (
          <Alert tone="error" role="alert" title="Error al consultar eventos">
            <div className={styles.errorRow}>
              <span>{error}</span>
              <Button size="sm" variant="secondary" onClick={onRefresh} disabled={refreshing}>
                Reintentar
              </Button>
            </div>
          </Alert>
        )}

        {loading ? (
          <div className={styles.grid} aria-busy="true" aria-label="Cargando encuentros">
            <div className={styles.skeleton} />
            <div className={styles.skeleton} />
          </div>
        ) : visibleEvents.length > 0 ? (
          <div className={styles.grid}>
            {visibleEvents.map(event => (
              <EventCard
                key={event.id}
                evento={event}
                chainTimestamp={chainTimestamp}
                onSelect={onSelectEvent}
              />
            ))}
          </div>
        ) : !error && (
          <Card className={styles.emptyCard}>
            <Icon name="search" size={22} />
            {!eventos.length ? (
              <>
                <h3>No hay eventos registrados</h3>
                {isArbitro && <Button onClick={onGoAdmin}>Crear primer evento</Button>}
              </>
            ) : (
              <>
                <h3>No encontramos encuentros con esos filtros</h3>
                <Button variant="secondary" onClick={() => onChangeListing({ query: "", filter: "all" })}>
                  Limpiar filtros
                </Button>
              </>
            )}
          </Card>
        )}
      </section>
    </div>
  );
}
