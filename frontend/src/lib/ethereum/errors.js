import { Interface } from "ethers";

const CUSTOM_ERROR_MESSAGES = {
  OwnableUnauthorizedAccount: "Solo la cuenta del árbitro puede realizar esta operación.",
  EventoInexistente: "El identificador del evento no existe en el contrato.",
  DescripcionVacia: "La descripción del evento no puede estar vacía.",
  OpcionesInvalidas: "Las dos opciones del evento deben tener un nombre válido.",
  FechaLimiteInvalida: "La fecha límite debe ser posterior al momento actual de la red.",
  EstadoInvalido: "El estado actual del evento no permite ejecutar esta acción.",
  PlazoVencido: "El plazo para apostar en este evento ya ha vencido.",
  OpcionInvalida: "Debes seleccionar una opción válida (Opción A u Opción B).",
  MontoCero: "El monto de la apuesta debe ser mayor que 0 ETH.",
  NoEsResolvible: "El evento debe estar cerrado o haber vencido su fecha límite para resolverse.",
  YaCobrado: "Esta billetera ya reclamó su premio o reembolso en este evento.",
  SinApuestas: "Esta billetera no registra apuestas en este evento.",
  ApuestaPerdedora: "Tu billetera solo apostó a la opción perdedora.",
  TransferenciaFallida: "Falló la transferencia de ETH; el cobro fue revertido para que puedas reintentarlo.",
};

function extractRevertData(error) {
  return (
    error?.data ||
    error?.error?.data ||
    error?.info?.error?.data ||
    error?.receipt?.revertReason ||
    null
  );
}

export function parseContractError(error, abi = []) {
  if (!error) return "Ocurrió un error inesperado.";

  const codes = [
    error?.code,
    error?.error?.code,
    error?.info?.error?.code,
    error?.cause?.code,
  ];
  if (codes.includes(4001) || codes.includes("ACTION_REJECTED")) {
    return "Operación rechazada en MetaMask por el usuario.";
  }

  const fullText = [
    error?.shortMessage,
    error?.message,
    error?.error?.message,
    error?.info?.error?.message,
  ]
    .filter(Boolean)
    .join(" ");
  const message = String(error?.shortMessage || error?.message || "");

  if (
    fullText.toLowerCase().includes("user rejected") ||
    fullText.toLowerCase().includes("user denied")
  ) {
    return "Operación rechazada en MetaMask por el usuario.";
  }

  if (codes.includes("INSUFFICIENT_FUNDS") || fullText.toLowerCase().includes("insufficient funds")) {
    return "Saldo insuficiente en la billetera para cubrir el monto y el gas.";
  }

  if (fullText.toLowerCase().includes("nonce")) {
    return "Error de nonce en MetaMask. Si reiniciaste la red local, borra los datos de actividad de la cuenta en MetaMask.";
  }

  const revertData = extractRevertData(error);
  if (revertData && typeof revertData === "string" && revertData.startsWith("0x") && abi.length > 0) {
    try {
      const iface = new Interface(abi);
      const parsed = iface.parseError(revertData);
      if (parsed && CUSTOM_ERROR_MESSAGES[parsed.name]) {
        return CUSTOM_ERROR_MESSAGES[parsed.name];
      }
      if (parsed?.name) {
        return `Operación revertida por el contrato (${parsed.name}).`;
      }
    } catch {
      // Continuar con fallback de texto
    }
  }

  if (error?.reason && CUSTOM_ERROR_MESSAGES[error.reason]) {
    return CUSTOM_ERROR_MESSAGES[error.reason];
  }

  for (const [errorName, friendly] of Object.entries(CUSTOM_ERROR_MESSAGES)) {
    if (message.includes(errorName)) {
      return friendly;
    }
  }

  if (error?.reason) {
    return `Transacción rechazada: ${error.reason}`;
  }

  if (message) {
    return message;
  }

  return "La operación no pudo completarse.";
}
