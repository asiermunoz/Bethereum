import { useCallback, useEffect, useRef, useState } from "react";
import { parseEther } from "ethers";
import {
  createWriteContract,
  fetchAllEventos,
  fetchUserEventState,
} from "../../lib/ethereum/contract";
import { parseContractError } from "../../lib/ethereum/errors";

const INITIAL_TX_STATE = {
  status: "idle",
  actionKey: null,
  label: "",
  txHash: null,
  errorMessage: null,
};

const EMPTY_USER_STATE = {
  apuestaA: 0n,
  apuestaB: 0n,
  reclamo: { monto: 0n, disponible: false, yaCobrado: false, esReembolso: false },
};

const pendingStatuses = new Set(["validating", "awaiting_signature", "confirming"]);

export function useEvents({ deployment, readContract, readProvider, wallet }) {
  const [eventos, setEventos] = useState([]);
  const [chainTimestamp, setChainTimestamp] = useState(() => Math.floor(Date.now() / 1000));
  const [blockNumber, setBlockNumber] = useState(null);
  const [loadingEventos, setLoadingEventos] = useState(true);
  const [refreshingEventos, setRefreshingEventos] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const lastBlock = useRef(null);
  const listRequest = useRef(0);

  const [selectedEventId, setSelectedEventId] = useState(null);
  const [userResult, setUserResult] = useState(null);
  const [userRevision, setUserRevision] = useState(0);
  const userKey = selectedEventId && wallet.account ? `${selectedEventId}:${wallet.account.toLowerCase()}` : null;
  const currentUserResult = userResult?.key === userKey && userResult?.revision === userRevision
    ? userResult
    : null;

  const [txState, setTxState] = useState(INITIAL_TX_STATE);
  const [recentTxs, setRecentTxs] = useState([]);
  const transactionInFlight = useRef(false);

  const loadEventos = useCallback(async (feedback = false) => {
    const request = ++listRequest.current;
    if (feedback) setRefreshingEventos(true);
    try {
      const [list, block, chain] = await Promise.all([
        fetchAllEventos(readContract),
        readProvider.getBlock("latest"),
        readProvider.send("eth_chainId", []),
      ]);
      if (Number.parseInt(chain, 16) !== deployment.chainId) throw new Error("Red local incorrecta");
      if (request !== listRequest.current) return;
      if (block) {
        lastBlock.current = block.number;
        setBlockNumber(block.number);
      }
      setEventos(list);
      setChainTimestamp(Math.max(Math.floor(Date.now() / 1000), block?.timestamp ?? 0));
      setLoadError(null);
    } catch {
      if (request === listRequest.current) {
        setLoadError("Comprueba que Anvil esté activo en la red local y vuelve a intentarlo.");
      }
    } finally {
      if (request === listRequest.current) {
        setLoadingEventos(false);
        setRefreshingEventos(false);
      }
    }
  }, [deployment.chainId, readContract, readProvider]);

  const refreshUserState = useCallback(() => setUserRevision(value => value + 1), []);
  const refreshEventos = useCallback(() => {
    refreshUserState();
    return loadEventos(true);
  }, [loadEventos, refreshUserState]);

  useEffect(() => {
    let active = true;
    loadEventos();
    const interval = window.setInterval(async () => {
      if (document.hidden) return;
      setChainTimestamp(previous => Math.max(previous, Math.floor(Date.now() / 1000)));
      try {
        const block = await readProvider.getBlockNumber();
        if (active && block !== lastBlock.current) {
          refreshUserState();
          loadEventos();
        }
      } catch {
        // La siguiente actualización manual muestra la acción de recuperación.
      }
    }, 4_000);
    return () => {
      active = false;
      listRequest.current++;
      window.clearInterval(interval);
    };
  }, [loadEventos, readProvider, refreshUserState]);

  useEffect(() => {
    if (!userKey) return;
    let active = true;
    fetchUserEventState(readContract, selectedEventId, wallet.account)
      .then(state => {
        if (active) setUserResult({ key: userKey, revision: userRevision, state });
      })
      .catch(() => {
        if (active) setUserResult({
          key: userKey,
          revision: userRevision,
          error: "No pudimos consultar tus apuestas y cobros. Vuelve a cargar el estado de tu cuenta.",
        });
      });
    return () => {
      active = false;
    };
  }, [readContract, selectedEventId, userKey, userRevision, wallet.account]);

  const clearTxState = useCallback(() => setTxState(INITIAL_TX_STATE), []);

  const executeWrite = useCallback(async ({ actionKey, label, prepare }) => {
    if (transactionInFlight.current) return false;

    let txHash = null;
    const update = (status, errorMessage = null) => {
      setTxState({ status, actionKey, label, txHash, errorMessage });
    };

    const { account, ethereum, isWrongNetwork, expectedChainId } = wallet;
    if (!account || !ethereum) {
      update("error", "Conecta MetaMask para realizar esta operación.");
      return false;
    }
    if (isWrongNetwork) {
      update("error", `Cambia MetaMask a Ethereum local (red ${expectedChainId}) antes de firmar.`);
      return false;
    }

    transactionInFlight.current = true;
    update("validating");
    try {
      const request = await prepare(readContract);
      const balance = await readProvider.getBalance(account);
      if (balance <= (request.value ?? 0n)) {
        update("error", parseContractError({ code: "INSUFFICIENT_FUNDS" }));
        return false;
      }

      await readProvider.estimateGas({ ...request, from: account });
      const writeContract = await createWriteContract(deployment, ethereum, account);
      const signingChain = await writeContract.runner.provider.getNetwork();
      if (signingChain.chainId !== BigInt(expectedChainId)) {
        update("error", `Cambia MetaMask a Ethereum local (red ${expectedChainId}) antes de firmar.`);
        return false;
      }
      update("awaiting_signature");
      const transaction = await writeContract.runner.sendTransaction(request);
      txHash = transaction.hash;
      update("confirming");

      await transaction.wait();
      await Promise.allSettled([loadEventos(), wallet.refreshBalance()]);
      refreshUserState();

      update("confirmed");
      setRecentTxs(previous => [{ hash: txHash, label }, ...previous.slice(0, 9)]);
      return true;
    } catch (error) {
      update("error", parseContractError(error, deployment.abi));
      return false;
    } finally {
      transactionInFlight.current = false;
    }
  }, [deployment, loadEventos, readContract, readProvider, refreshUserState, wallet]);

  const crearEvento = useCallback(
    ({ descripcion, opcionA, opcionB, fechaLimiteUnix }) =>
      executeWrite({
        actionKey: "crearEvento",
        label: `Evento creado · ${descripcion.trim()}`,
        prepare: contract =>
          contract.crearEvento.populateTransaction(
            descripcion.trim(),
            opcionA.trim(),
            opcionB.trim(),
            BigInt(fechaLimiteUnix),
          ),
      }),
    [executeWrite],
  );

  const apostar = useCallback(
    ({ idEvento, opcion, montoEth }) =>
      executeWrite({
        actionKey: `apostar-${idEvento}`,
        label: `Apuesta de ${montoEth} ETH registrada en el evento #${idEvento}`,
        prepare: contract => contract.apostar.populateTransaction(BigInt(idEvento), Number(opcion), {
          value: parseEther(montoEth),
        }),
      }),
    [executeWrite],
  );

  const cerrarApuestas = useCallback(
    idEvento =>
      executeWrite({
        actionKey: `cerrar-${idEvento}`,
        label: `Apuestas cerradas en el evento #${idEvento}`,
        prepare: contract => contract.cerrarApuestas.populateTransaction(BigInt(idEvento)),
      }),
    [executeWrite],
  );

  const resolverEvento = useCallback(
    ({ idEvento, opcionGanadora }) =>
      executeWrite({
        actionKey: `resolver-${idEvento}`,
        label: `Resultado confirmado en el evento #${idEvento}`,
        prepare: contract => contract.resolverEvento.populateTransaction(
          BigInt(idEvento), Number(opcionGanadora),
        ),
      }),
    [executeWrite],
  );

  const cancelarEvento = useCallback(
    idEvento =>
      executeWrite({
        actionKey: `cancelar-${idEvento}`,
        label: `Evento #${idEvento} cancelado. Los apostadores pueden reclamar su reembolso.`,
        prepare: contract => contract.cancelarEvento.populateTransaction(BigInt(idEvento)),
      }),
    [executeWrite],
  );

  const reclamarPremio = useCallback(
    idEvento =>
      executeWrite({
        actionKey: `reclamar-${idEvento}`,
        label: `Cobro del evento #${idEvento} enviado a tu billetera`,
        prepare: contract => contract.reclamarPremio.populateTransaction(BigInt(idEvento)),
      }),
    [executeWrite],
  );

  return {
    eventos,
    chainTimestamp,
    blockNumber,
    loadingEventos,
    refreshingEventos,
    loadError,
    selectedEventId,
    setSelectedEventId,
    userEventState: currentUserResult?.state ?? EMPTY_USER_STATE,
    loadingUserState: Boolean(userKey && !currentUserResult),
    userStateError: currentUserResult?.error,
    txState,
    isTxPending: pendingStatuses.has(txState.status),
    recentTxs,
    clearTxState,
    refreshEventos,
    refreshUserState,
    crearEvento,
    apostar,
    cerrarApuestas,
    resolverEvento,
    cancelarEvento,
    reclamarPremio,
  };
}
