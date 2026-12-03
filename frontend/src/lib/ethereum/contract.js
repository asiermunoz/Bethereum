import { BrowserProvider, Contract, FetchRequest, JsonRpcProvider } from "ethers";

export function createReadProvider(rpcUrl, chainId) {
  const request = new FetchRequest(rpcUrl);
  request.timeout = 6_000;
  return new JsonRpcProvider(request, chainId, { staticNetwork: true });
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

async function readBlockTimestamps(readProvider, logs) {
  const blockNumbers = [...new Set(logs.map(log => log.blockNumber))];
  const blocks = await Promise.all(blockNumbers.map(number => readProvider.getBlock(number)));
  return new Map(blockNumbers.map((number, index) => [number, blocks[index]?.timestamp]));
}

function summarizeLog(log, timestamps) {
  return {
    id: `${log.transactionHash}:${log.index}`,
    eventId: Number(log.args.idEvento),
    hash: log.transactionHash,
    blockNumber: log.blockNumber,
    timestamp: timestamps.get(log.blockNumber),
    amount: BigInt(log.args.monto),
  };
}

const inChainOrder = (a, b) => a.blockNumber - b.blockNumber || a.index - b.index;

export async function fetchEventBets(contract, readProvider, eventId, toBlock = "latest") {
  const logs = await contract.queryFilter(contract.filters.ApuestaRegistrada(eventId), 0, toBlock);
  const timestamps = await readBlockTimestamps(readProvider, logs);
  return logs.sort(inChainOrder).map(log => ({
    ...summarizeLog(log, timestamps),
    bettor: log.args.apostador,
    option: Number(log.args.opcion),
  }));
}

export async function fetchBetHistory(contract, readProvider, address, toBlock = "latest") {
  const [betLogs, claimLogs] = await Promise.all([
    contract.queryFilter(contract.filters.ApuestaRegistrada(null, address), 0, toBlock),
    contract.queryFilter(contract.filters.PremioReclamado(null, address), 0, toBlock),
  ]);
  const timestamps = await readBlockTimestamps(readProvider, [...betLogs, ...claimLogs]);
  const summarize = log => summarizeLog(log, timestamps);
  const latestFirst = (a, b) => inChainOrder(b, a);
  return {
    bets: betLogs.sort(latestFirst).map(log => ({ ...summarize(log), option: Number(log.args.opcion) })),
    claims: claimLogs.sort(latestFirst).map(log => ({ ...summarize(log), refund: Boolean(log.args.esReembolso) })),
  };
}
