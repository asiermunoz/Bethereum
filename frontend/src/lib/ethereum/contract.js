import { BrowserProvider, Contract, JsonRpcProvider } from "ethers";

export function createReadProvider(rpcUrl) {
  return new JsonRpcProvider(rpcUrl);
}

export function createReadContract(deployment, provider) {
  return new Contract(deployment.address, deployment.abi, provider);
}

export async function createWriteContract(deployment, ethereumProvider, accountAddress = undefined) {
  const browserProvider = new BrowserProvider(ethereumProvider);
  const signer = accountAddress
    ? await browserProvider.getSigner(accountAddress)
    : await browserProvider.getSigner();
  return new Contract(deployment.address, deployment.abi, signer);
}

export function normalizeEvento(raw) {
  const pozoOpcionA = BigInt(raw.pozoOpcionA);
  const pozoOpcionB = BigInt(raw.pozoOpcionB);
  return {
    id: Number(raw.id),
    descripcion: raw.descripcion,
    opcionA: raw.opcionA,
    opcionB: raw.opcionB,
    fechaLimite: Number(raw.fechaLimite),
    pozoOpcionA,
    pozoOpcionB,
    pozoTotal: pozoOpcionA + pozoOpcionB,
    opcionGanadora: Number(raw.opcionGanadora),
    estado: Number(raw.estado),
  };
}

export async function fetchAllEventos(contract) {
  const total = Number(await contract.totalEventos());
  if (total === 0) return [];

  const ids = Array.from({ length: total }, (_, idx) => BigInt(idx + 1));
  const rawEvents = await Promise.all(ids.map((id) => contract.obtenerEvento(id)));
  return rawEvents.map(normalizeEvento).reverse();
}

export async function fetchUserEventState(contract, eventoId, userAddress) {
  if (!userAddress) {
    return {
      apuestaA: 0n,
      apuestaB: 0n,
      reclamo: {
        monto: 0n,
        disponible: false,
        yaCobrado: false,
        esReembolso: false,
      },
    };
  }

  const id = BigInt(eventoId);
  const [apuestaA, apuestaB, reclamoRaw] = await Promise.all([
    contract.apuestas(id, userAddress, 1),
    contract.apuestas(id, userAddress, 2),
    contract.calcularReclamo(id, userAddress),
  ]);

  return {
    apuestaA: BigInt(apuestaA),
    apuestaB: BigInt(apuestaB),
    reclamo: {
      monto: BigInt(reclamoRaw[0]),
      disponible: Boolean(reclamoRaw[1]),
      yaCobrado: Boolean(reclamoRaw[2]),
      esReembolso: Boolean(reclamoRaw[3]),
    },
  };
}
