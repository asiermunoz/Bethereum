export function getOtterscanBaseUrl() {
  if (typeof window !== "undefined" && window.location?.hostname) {
    return `http://${window.location.hostname}:5100`;
  }
  return "http://127.0.0.1:5100";
}

export function getOtterscanTxUrl(txHash) {
  if (!txHash) return null;
  return `${getOtterscanBaseUrl()}/tx/${txHash}`;
}

export function getOtterscanAddressUrl(address) {
  if (!address) return null;
  return `${getOtterscanBaseUrl()}/address/${address}`;
}
