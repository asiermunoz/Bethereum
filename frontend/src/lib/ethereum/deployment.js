export async function loadDeployment(fetchImpl = fetch) {
  const response = await fetchImpl("/deployment/deployment.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`No se pudo cargar deployment.json (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!data?.address || !Array.isArray(data?.abi) || !data?.chainId) {
    throw new Error("El archivo deployment.json tiene un formato inválido.");
  }

  return {
    chainId: Number(data.chainId),
    address: data.address,
    abi: data.abi,
  };
}

export function getLocalRpcUrl() {
  if (typeof window !== "undefined" && window.location?.hostname) {
    return `http://${window.location.hostname}:8545`;
  }
  return "http://127.0.0.1:8545";
}

export const LOCAL_NETWORK_PARAMS = {
  chainIdHex: "0x7a69", // 31337
  chainName: "Ethereum Local (Anvil)",
  nativeCurrency: {
    name: "Ether",
    symbol: "ETH",
    decimals: 18,
  },
};
