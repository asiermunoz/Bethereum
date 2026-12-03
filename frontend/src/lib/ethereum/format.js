import { formatEther } from "ethers";

export const ESTADO_EVENTO = {
  0: "ABIERTO",
  1: "CERRADO",
  2: "RESUELTO",
  3: "CANCELADO",
};

export function shortenAddress(address) {
  if (!address || address.length < 10) return address || "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function shortenHash(hash) {
  if (!hash || hash.length < 14) return hash || "";
  return `${hash.slice(0, 10)}...${hash.slice(-6)}`;
}

export function formatEth(weiValue, maxDecimals = 4) {
  if (weiValue === undefined || weiValue === null) return "0";
  const formatted = formatEther(weiValue);
  const [integerPart, decimalPart] = formatted.split(".");
  if (!decimalPart) return integerPart;
  const trimmed = decimalPart.slice(0, maxDecimals).replace(/0+$/, "");
  return trimmed ? `${integerPart}.${trimmed}` : integerPart;
}

export function formatTimestamp(unixSeconds) {
  const num = Number(unixSeconds);
  if (!Number.isFinite(num) || num <= 0) return "—";
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(num * 1000));
}

export function isDeadlinePassed(fechaLimiteUnix, nowSeconds = Math.floor(Date.now() / 1000)) {
  return Number(fechaLimiteUnix) <= nowSeconds;
}

export function poolSharePercent(amount, total) {
  if (total === 0n) return 0;
  return Number((amount * 1000n + total / 2n) / total) / 10;
}
