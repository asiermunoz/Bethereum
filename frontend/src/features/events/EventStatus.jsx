import React from "react";
import { Badge } from "../../components/ui/Badge";
import { isDeadlinePassed } from "../../lib/ethereum/format";

const statuses = [
  ["success", "Abierto"],
  ["warning", "Cerrado"],
  ["info", "Resuelto"],
  ["error", "Cancelado"],
];

export function getEventStatus(event, chainTimestamp) {
  if (event.estado === 0 && isDeadlinePassed(event.fechaLimite, chainTimestamp)) {
    return ["warning", "Plazo vencido"];
  }
  return statuses[event.estado] ?? ["neutral", "Estado desconocido"];
}

export function EventStatus({ event, chainTimestamp }) {
  const [tone, label] = getEventStatus(event, chainTimestamp);
  return <Badge tone={tone}>{label}</Badge>;
}
