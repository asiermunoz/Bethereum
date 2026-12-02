import { useCallback, useEffect, useState } from "react";
import { parseEther } from "ethers";
import {
  createWriteContract,
  fetchAllEventos,
  fetchUserEventState,
} from "../../lib/ethereum/contract";
import { parseContractError } from "../../lib/ethereum/errors";

const INITIAL_TX_STATE = {
  status: "idle", // idle | awaiting_signature | confirming | confirmed | error
  actionKey: null,
  label: "",
  txHash: null,
  errorMessage: null,
};

export function useEvents({ deployment, readContract, readProvider, wallet }) {
  const [eventos, setEventos] = useState([]);
  const [chainTimestamp, setChainTimestamp] = useState(() => Math.floor(Date.now() / 1000));
  const [loadingEventos, setLoadingEventos] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [selectedEventId, setSelectedEventId] = useState(null);
  const [userEventState, setUserEventState] = useState({
    apuestaA: 0n,
    apuestaB: 0n,
    reclamo: {
      monto: 0n,
      disponible: false,
      yaCobrado: false,
      esReembolso: false,
    },
  });
  const [loadingUserState, setLoadingUserState] = useState(false);

  const [txState, setTxState] = useState(INITIAL_TX_STATE);
  const [recentTxs, setRecentTxs] = useState([]);

  const loadEventos = useCallback(async () => {
    if (!readContract) return;
    setLoadError(null);
    try {
      const [list, rawBlock] = await Promise.all([
        fetchAllEventos(readContract),
        readProvider?.send
          ? readProvider.send("eth_getBlockByNumber", ["latest", false]).catch(() => null)
          : readProvider
            ? readProvider.getBlock("latest").catch(() => null)
            : Promise.resolve(null),
      ]);
      setEventos(list);
      const blockTs =
        typeof rawBlock?.timestamp === "string"
          ? Number.parseInt(rawBlock.timestamp, 16)
          : Number(rawBlock?.timestamp);
      if (Number.isFinite(blockTs) && blockTs > 0) {
        setChainTimestamp(Math.max(Math.floor(Date.now() / 1000), blockTs));
      }
    } catch (err) {
      setLoadError(err?.message || "No se pudieron consultar los eventos del contrato.");
    } finally {
      setLoadingEventos(false);
    }
  }, [readContract, readProvider]);

  const loadUserState = useCallback(async () => {
    if (!readContract || !selectedEventId) return;
    setLoadingUserState(true);
    try {
      const state = await fetchUserEventState(readContract, selectedEventId, wallet.account);
      setUserEventState(state);
    } catch {
      // Si el evento todavía no existe o hay error puntual, mantener estado limpio
    } finally {
      setLoadingUserState(false);
    }
  }, [readContract, selectedEventId, wallet.account]);

  useEffect(() => {
    loadEventos();
  }, [loadEventos]);

  useEffect(() => {
    loadUserState();
  }, [loadUserState]);

  const clearTxState = useCallback(() => {
    setTxState(INITIAL_TX_STATE);
  }, []);

  const executeWrite = useCallback(
    async ({ actionKey, label, send }) => {
      if (!wallet.account || !wallet.ethereum) {
        setTxState({
          status: "error",
          actionKey,
          label,
          txHash: null,
          errorMessage: "Conecta tu billetera MetaMask antes de enviar una transacción.",
        });
        return false;
      }

      if (wallet.isWrongNetwork) {
        setTxState({
          status: "error",
          actionKey,
          label,
          txHash: null,
          errorMessage: `MetaMask está en la red ${wallet.chainId}. Cambia a Ethereum Local (Chain ID ${wallet.expectedChainId}) antes de firmar.`,
        });
        return false;
      }

      setTxState({
        status: "awaiting_signature",
        actionKey,
        label,
        txHash: null,
        errorMessage: null,
      });

      try {
        const writeContract = await createWriteContract(deployment, wallet.ethereum, wallet.account);
        const tx = await send(writeContract);

        setTxState({
          status: "confirming",
          actionKey,
          label,
          txHash: tx.hash,
          errorMessage: null,
        });

        await tx.wait();

        await Promise.all([loadEventos(), loadUserState(), wallet.refreshBalance()]);

        setTxState({
          status: "confirmed",
          actionKey,
          label,
          txHash: tx.hash,
          errorMessage: null,
        });

        setRecentTxs((prev) => [
          {
            hash: tx.hash,
            label,
            actionKey,
            timestamp: Date.now(),
          },
          ...prev.slice(0, 9),
        ]);

        return true;
      } catch (err) {
        setTxState({
          status: "error",
          actionKey,
          label,
          txHash: null,
          errorMessage: parseContractError(err, deployment?.abi),
        });
        return false;
      }
    },
    [deployment, loadEventos, loadUserState, wallet],
  );

  const crearEvento = useCallback(
    async ({ descripcion, opcionA, opcionB, fechaLimiteUnix }) =>
      executeWrite({
        actionKey: "crearEvento",
        label: `Crear evento "${descripcion.trim()}"`,
        send: (contract) =>
          contract.crearEvento(
            descripcion.trim(),
            opcionA.trim(),
            opcionB.trim(),
            BigInt(fechaLimiteUnix),
          ),
      }),
    [executeWrite],
  );

  const apostar = useCallback(
    async ({ idEvento, opcion, montoEth }) =>
      executeWrite({
        actionKey: `apostar-${idEvento}`,
        label: `Apostar ${montoEth} ETH en evento #${idEvento}`,
        send: (contract) =>
          contract.apostar(BigInt(idEvento), Number(opcion), {
            value: parseEther(String(montoEth)),
          }),
      }),
    [executeWrite],
  );

  const cerrarApuestas = useCallback(
    async (idEvento) =>
      executeWrite({
        actionKey: `cerrar-${idEvento}`,
        label: `Cerrar apuestas del evento #${idEvento}`,
        send: (contract) => contract.cerrarApuestas(BigInt(idEvento)),
      }),
    [executeWrite],
  );

  const resolverEvento = useCallback(
    async ({ idEvento, opcionGanadora }) =>
      executeWrite({
        actionKey: `resolver-${idEvento}`,
        label: `Resolver evento #${idEvento}`,
        send: (contract) => contract.resolverEvento(BigInt(idEvento), Number(opcionGanadora)),
      }),
    [executeWrite],
  );

  const cancelarEvento = useCallback(
    async (idEvento) =>
      executeWrite({
        actionKey: `cancelar-${idEvento}`,
        label: `Cancelar evento #${idEvento}`,
        send: (contract) => contract.cancelarEvento(BigInt(idEvento)),
      }),
    [executeWrite],
  );

  const reclamarPremio = useCallback(
    async (idEvento) =>
      executeWrite({
        actionKey: `reclamar-${idEvento}`,
        label: `Reclamar cobro del evento #${idEvento}`,
        send: (contract) => contract.reclamarPremio(BigInt(idEvento)),
      }),
    [executeWrite],
  );

  return {
    eventos,
    chainTimestamp,
    loadingEventos,
    loadError,
    selectedEventId,
    setSelectedEventId,
    userEventState,
    loadingUserState,
    txState,
    isTxPending: txState.status === "awaiting_signature" || txState.status === "confirming",
    recentTxs,
    clearTxState,
    refreshEventos: loadEventos,
    crearEvento,
    apostar,
    cerrarApuestas,
    resolverEvento,
    cancelarEvento,
    reclamarPremio,
  };
}
