import { Interface } from "ethers";

const CUSTOM_ERROR_MESSAGES = {
  OwnableUnauthorizedAccount: "Solo la cuenta del árbitro puede realizar esta operación.",
  EventoInexistente: "El identificador del evento no existe en el contrato.",
  DescripcionVacia: "La descripción del evento no puede estar vacía.",
  OpcionesInvalidas: "Las dos opciones del evento deben tener un nombre válido.",
  FechaLimiteInvalida: "La fecha límite debe ser posterior al momento actual de la red.",
  EstadoInvalido: "El evento cambió de estado. Actualiza sus datos antes de volver a intentarlo.",
  PlazoVencido: "El plazo para apostar en este evento ya ha vencido.",
  OpcionInvalida: "Debes seleccionar una opción válida (Opción A u Opción B).",
  MontoCero: "El monto de la apuesta debe ser mayor que 0 ETH.",
  NoEsResolvible: "El evento debe estar cerrado o haber vencido su fecha límite para resolverse.",
  YaCobrado: "Esta billetera ya reclamó su premio o reembolso en este evento.",
  SinApuestas: "Esta billetera no registra apuestas en este evento.",
  ApuestaPerdedora: "Tu billetera solo apostó a la opción perdedora.",
  TransferenciaFallida: "El cobro no se completó. Vuelve a intentarlo desde el detalle del evento.",
};

function collectErrors(error) {
  const found = new Set();
  const queue = [error];
  for (const current of queue) {
    if (!current || typeof current !== "object" || found.has(current)) continue;
    found.add(current);
    queue.push(current.error, current.info?.error, current.cause, current.data, current.originalError);
  }
  return [...found];
}

export const INSUFFICIENT_TEST_ETH =
  "Saldo insuficiente para el monto y la comisión. Elige una cuenta con ETH de prueba o reduce el monto.";

export function parseContractError(error, abi = []) {
  const source = collectErrors(error);
  const codes = source.map(item => String(item.code));
  const text = source.flatMap(item => [item.shortMessage, item.message, item.reason]).filter(
    message => typeof message === "string",
  ).join(" ");
  const normalized = text.toLowerCase();

  if (codes.includes("4001") || codes.includes("ACTION_REJECTED") || /user (rejected|denied)/.test(normalized)) {
    return "Operación rechazada en MetaMask. Vuelve a iniciarla cuando quieras firmar.";
  }

  if (codes.includes("-32002")) {
    return "MetaMask ya tiene una solicitud abierta. Abre la extensión y atiéndela antes de continuar.";
  }

  if (codes.includes("INSUFFICIENT_FUNDS") || normalized.includes("insufficient funds")) {
    return INSUFFICIENT_TEST_ETH;
  }

  if (abi.length > 0) {
    const iface = new Interface(abi);
    for (const item of source) {
      for (const data of [item.data, item.result, item.receipt?.revertReason]) {
        if (typeof data !== "string" || !/^0x[\da-f]{8,}$/i.test(data)) continue;
        try {
          const parsed = iface.parseError(data);
          if (parsed && CUSTOM_ERROR_MESSAGES[parsed.name]) return CUSTOM_ERROR_MESSAGES[parsed.name];
        } catch {
          // En errores de proveedor el siguiente nivel puede contener los datos.
        }
      }
    }
  }

  for (const [errorName, friendly] of Object.entries(CUSTOM_ERROR_MESSAGES)) {
    if (text.includes(errorName)) return friendly;
  }

  if (codes.includes("TRANSACTION_REPLACED")) {
    return "La transacción cambió en MetaMask. Revisa la actividad de la billetera antes de volver a intentarlo.";
  }
  if (codes.includes("NONCE_EXPIRED") || normalized.includes("nonce")) {
    return "La cuenta tiene una transacción anterior pendiente. Revisa su actividad en MetaMask antes de reintentar.";
  }
  if (codes.some(code => ["NETWORK_ERROR", "SERVER_ERROR", "TIMEOUT", "4900", "4901"].includes(code))) {
    return "No pudimos conectar con Ethereum local. Comprueba la red 31337 y vuelve a intentarlo.";
  }
  if (codes.includes("CALL_EXCEPTION") || /missing revert data|execution reverted/.test(normalized)) {
    return "Ethereum rechazó la operación. Actualiza el evento y revisa su estado, tu cuenta y tu saldo antes de reintentar.";
  }

  return "No pudimos completar la operación. Revisa tu conexión a MetaMask y la actividad de la cuenta antes de reintentar.";
}
