import React, { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { Icon } from "../../components/ui/Icon";
import { AdminEventList } from "./AdminEventList";
import { EventCard } from "./EventCard";
import styles from "./AdminPanel.module.css";

const templates = [
  { id: "clasico", optionA: "Real Madrid", optionB: "Barcelona" },
  { id: "baloncesto", optionA: "Lakers", optionB: "Celtics" },
  { id: "selecciones", optionA: "Argentina", optionB: "Brasil" },
];

const deadlines = [
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "1 hora" },
  { minutes: 180, label: "3 horas" },
  { minutes: 1440, label: "24 horas" },
];

const defaultMinutes = 60;

const pendingLabels = {
  validating: "Verificando evento…",
  awaiting_signature: "Esperando firma…",
  confirming: "Confirmando creación…",
};

function currentTimestamp(chainTimestamp) {
  return Math.max(Math.floor(Date.now() / 1000), chainTimestamp || 0);
}

function localDateInput(timestamp) {
  const date = new Date(timestamp * 1000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function deadlineFromNow(chainTimestamp, minutes) {
  return localDateInput(Math.ceil(currentTimestamp(chainTimestamp) / 60) * 60 + minutes * 60);
}

function initialDraft(chainTimestamp) {
  return {
    template: "",
    description: "",
    optionA: "",
    optionB: "",
    minutes: defaultMinutes,
    deadline: deadlineFromNow(chainTimestamp, defaultMinutes),
  };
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
  const [draft, setDraft] = useState(() => initialDraft(chainTimestamp));
  const [submitted, setSubmitted] = useState(false);

  if (!wallet.isArbitro) {
    return (
      <Alert tone="warning" title="Acceso restringido al árbitro">
        Selecciona la cuenta del árbitro en MetaMask para administrar los encuentros.
      </Alert>
    );
  }

  const disabled = wallet.isWrongNetwork || isTxPending;
  const opcionA = draft.optionA.trim();
  const opcionB = draft.optionB.trim();
  const suggestedName = opcionA && opcionB ? `${opcionA} vs. ${opcionB}` : "";
  const descripcion = draft.description.trim() || suggestedName;
  const fechaLimiteUnix = Math.floor(Date.parse(draft.deadline) / 1000);
  const invalidDeadline = !Number.isFinite(fechaLimiteUnix) || fechaLimiteUnix <= currentTimestamp(chainTimestamp);
  const sameTeam = opcionA && opcionB && opcionA.localeCompare(opcionB, "es", { sensitivity: "base" }) === 0;
  const teamSuggestions = [...new Set([
    ...templates.flatMap(template => [template.optionA, template.optionB]),
    ...eventos.flatMap(event => [event.opcionA, event.opcionB]),
  ])].sort((left, right) => left.localeCompare(right, "es"));

  const validation = {
    optionA: !opcionA ? "Escribe o elige el primer equipo." : undefined,
    optionB: !opcionB
      ? "Escribe o elige el segundo equipo."
      : sameTeam ? "Elige un equipo distinto al de la opción A." : undefined,
    deadline: invalidDeadline ? "Elige una fecha de cierre futura." : undefined,
  };
  const errors = submitted ? validation : {};
  const preview = {
    descripcion: descripcion || "Nuevo encuentro",
    opcionA: opcionA || "Equipo A",
    opcionB: opcionB || "Equipo B",
    pozoOpcionA: 0n,
    pozoOpcionB: 0n,
    pozoTotal: 0n,
    fechaLimite: fechaLimiteUnix,
  };

  const resetDraft = () => {
    setDraft(initialDraft(chainTimestamp));
    setSubmitted(false);
  };

  const chooseTemplate = id => {
    const selected = templates.find(template => template.id === id);
    setDraft(previous => selected
      ? { ...previous, template: id, optionA: selected.optionA, optionB: selected.optionB }
      : { ...previous, template: "" });
  };

  const updateTeam = (key, value) => {
    setDraft(previous => ({ ...previous, template: "", [key]: value }));
  };

  const swapTeams = () => {
    setDraft(previous => ({
      ...previous, template: "", optionA: previous.optionB, optionB: previous.optionA,
    }));
  };

  const chooseDeadline = minutes => {
    setDraft(previous => ({ ...previous, minutes, deadline: deadlineFromNow(chainTimestamp, minutes) }));
  };

  const submit = async event => {
    event.preventDefault();
    if (disabled) return;
    setSubmitted(true);
    if (Object.values(validation).some(Boolean)) return;
    const created = await onCreateEvent({ descripcion, opcionA, opcionB, fechaLimiteUnix });
    if (created) resetDraft();
  };

  const createLabel = isTxPending && txState.actionKey === "crearEvento"
    ? pendingLabels[txState.status] || "Creando evento…"
    : "Crear evento";

  return (
    <div className={styles.wrapper}>
      <header className={styles.pageHeading}>
        <div>
          <h1>Panel del árbitro</h1>
          <p>Configura los encuentros y controla sus resultados.</p>
        </div>
        <a href="#admin-events" className={styles.sectionLink}>Ir a eventos existentes</a>
      </header>

      <div className={styles.workspace}>
        <Card id="admin-form" className={styles.formCard}>
          <h2>Nuevo encuentro</h2>

          <form className={styles.form} onSubmit={submit} noValidate>
            <fieldset className={styles.formGroup} disabled={disabled}>
              <legend>Equipos y nombre</legend>
              <Field id="event-template" label="Plantilla de encuentro">
                <select id="event-template" value={draft.template} onChange={event => chooseTemplate(event.target.value)}>
                  <option value="">Personalizado</option>
                  {templates.map(template => (
                    <option key={template.id} value={template.id}>
                      {template.optionA} vs. {template.optionB}
                    </option>
                  ))}
                </select>
              </Field>

              <datalist id="event-teams">
                {teamSuggestions.map(team => <option key={team} value={team} />)}
              </datalist>
              <div className={styles.twoCols}>
                <Field id="event-opt-a" label="Opción A" error={errors.optionA}>
                  <input id="event-opt-a" type="text" list="event-teams" placeholder="Primer equipo"
                    value={draft.optionA} onChange={event => updateTeam("optionA", event.target.value)} />
                </Field>
                <Field id="event-opt-b" label="Opción B" error={errors.optionB}>
                  <input id="event-opt-b" type="text" list="event-teams" placeholder="Segundo equipo"
                    value={draft.optionB} onChange={event => updateTeam("optionB", event.target.value)} />
                </Field>
              </div>
              <div className={styles.swapAction}>
                <Button size="sm" variant="ghost" onClick={swapTeams} disabled={!opcionA && !opcionB}>
                  <Icon name="swap" size={16} /> Intercambiar equipos
                </Button>
              </div>

              <Field id="event-desc" label="Nombre del encuentro" hint="Si está vacío, se usan los nombres de los equipos.">
                <input id="event-desc" type="text" placeholder={suggestedName || "Ej. Final de la liga"}
                  value={draft.description}
                  onChange={event => setDraft(previous => ({ ...previous, description: event.target.value }))} />
              </Field>
            </fieldset>

            <fieldset className={styles.formGroup} disabled={disabled}>
              <legend>Cierre de apuestas</legend>
              <div className={styles.deadlines} role="group" aria-label="Plazos rápidos desde ahora">
                {deadlines.map(({ minutes, label }) => (
                  <button
                    type="button"
                    key={minutes}
                    aria-pressed={draft.minutes === minutes}
                    onClick={() => chooseDeadline(minutes)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <Field id="event-deadline" label="Fecha límite para apostar" hint="Hora local de tu dispositivo." error={errors.deadline}>
                <input id="event-deadline" type="datetime-local" value={draft.deadline}
                  min={localDateInput((Math.floor(currentTimestamp(chainTimestamp) / 60) + 1) * 60)}
                  onChange={event => setDraft(previous => ({ ...previous, minutes: null, deadline: event.target.value }))} />
              </Field>
            </fieldset>

            <div className={styles.actions}>
              <a href="#admin-preview" className={styles.previewJump}>Ver vista previa</a>
              <Button variant="ghost" onClick={resetDraft} disabled={disabled}>Restablecer borrador</Button>
              <Button type="submit" disabled={disabled}>{createLabel}</Button>
            </div>
          </form>
        </Card>

        <aside id="admin-preview" className={styles.preview} aria-labelledby="admin-preview-title">
          <header>
            <h2 id="admin-preview-title">Vista previa</h2>
            <p>Así se verá la tarjeta en Encuentros.</p>
          </header>
          <EventCard evento={preview} preview />
          <a href="#admin-form" className={styles.previewJump}>Volver al formulario</a>
        </aside>
      </div>

      <AdminEventList events={eventos} chainTimestamp={chainTimestamp} onSelectEvent={onSelectEvent} />
    </div>
  );
}
