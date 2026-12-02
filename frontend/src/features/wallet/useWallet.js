import { useCallback, useEffect, useState } from "react";
import { LOCAL_NETWORK_PARAMS, getLocalRpcUrl } from "../../lib/ethereum/deployment";
import { formatEth, shortenAddress } from "../../lib/ethereum/format";

const DISCONNECTED_KEY = "bethereum_wallet_disconnected";

export function useWallet({ deployment, readProvider, arbitroAddress }) {
  const ethereum = typeof window !== "undefined" ? window.ethereum : undefined;

  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [balanceWei, setBalanceWei] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [walletError, setWalletError] = useState(null);

  const expectedChainId = deployment?.chainId ?? 31337;
  const isWrongNetwork = Boolean(account && chainId !== null && chainId !== expectedChainId);
  const isArbitro = Boolean(
    account && arbitroAddress && account.toLowerCase() === arbitroAddress.toLowerCase(),
  );

  const refreshBalance = useCallback(
    async (targetAccount = account) => {
      if (!targetAccount || !readProvider) {
        setBalanceWei(null);
        return;
      }
      try {
        const balance = await readProvider.getBalance(targetAccount);
        setBalanceWei(balance);
      } catch {
        setBalanceWei(null);
      }
    },
    [account, readProvider],
  );

  const syncChainId = useCallback(async () => {
    if (!ethereum) return null;
    try {
      const hexChainId = await ethereum.request({ method: "eth_chainId" });
      const parsed = Number.parseInt(hexChainId, 16);
      setChainId(parsed);
      return parsed;
    } catch {
      return null;
    }
  }, [ethereum]);

  const applyAccount = useCallback(
    async (accounts) => {
      const next = accounts && accounts.length > 0 ? accounts[0] : null;
      setAccount(next);
      if (next) {
        await Promise.all([syncChainId(), refreshBalance(next)]);
      } else {
        setBalanceWei(null);
      }
    },
    [refreshBalance, syncChainId],
  );

  useEffect(() => {
    if (!ethereum) return undefined;

    const wasDisconnected =
      typeof sessionStorage !== "undefined" && sessionStorage.getItem(DISCONNECTED_KEY) === "1";

    if (!wasDisconnected) {
      ethereum
        .request({ method: "eth_accounts" })
        .then(applyAccount)
        .catch(() => {});
    } else {
      syncChainId();
    }

    const handleAccountsChanged = (accounts) => {
      if (accounts && accounts.length > 0) {
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.removeItem(DISCONNECTED_KEY);
        }
      }
      setWalletError(null);
      applyAccount(accounts);
    };

    const handleChainChanged = (hexChainId) => {
      const parsed = Number.parseInt(hexChainId, 16);
      setChainId(parsed);
      setWalletError(null);
      refreshBalance();
    };

    ethereum.on?.("accountsChanged", handleAccountsChanged);
    ethereum.on?.("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [applyAccount, ethereum, refreshBalance, syncChainId]);

  const connect = useCallback(async () => {
    if (!ethereum) {
      setWalletError("No se detectó MetaMask en este navegador. Instala o habilita la extensión EIP-1193.");
      return;
    }

    setIsConnecting(true);
    setWalletError(null);
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(DISCONNECTED_KEY);
      }
      const accounts = await ethereum.request({ method: "eth_requestAccounts" });
      await applyAccount(accounts);
    } catch (err) {
      if (err?.code === 4001) {
        setWalletError("Conexión cancelada en MetaMask por el usuario.");
      } else {
        setWalletError(err?.message || "No se pudo conectar la billetera MetaMask.");
      }
    } finally {
      setIsConnecting(false);
    }
  }, [applyAccount, ethereum]);

  const disconnect = useCallback(() => {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(DISCONNECTED_KEY, "1");
    }
    setAccount(null);
    setBalanceWei(null);
    setWalletError(null);
  }, []);

  const switchToLocalNetwork = useCallback(async () => {
    if (!ethereum) return;
    setWalletError(null);
    const hexId = `0x${expectedChainId.toString(16)}`;
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: hexId }],
      });
    } catch (err) {
      if (err?.code === 4902) {
        try {
          await ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: hexId,
                chainName: LOCAL_NETWORK_PARAMS.chainName,
                nativeCurrency: LOCAL_NETWORK_PARAMS.nativeCurrency,
                rpcUrls: [getLocalRpcUrl()],
              },
            ],
          });
        } catch (addErr) {
          setWalletError(addErr?.message || "No se pudo agregar la red Ethereum local en MetaMask.");
        }
      } else if (err?.code === 4001) {
        setWalletError("Cambio de red cancelado en MetaMask.");
      } else {
        setWalletError(err?.message || "No se pudo cambiar a la red local.");
      }
    }
  }, [ethereum, expectedChainId]);

  return {
    hasMetaMask: Boolean(ethereum),
    ethereum,
    account,
    shortAccount: shortenAddress(account),
    chainId,
    expectedChainId,
    balanceEth: balanceWei !== null ? formatEth(balanceWei, 4) : null,
    isArbitro,
    roleLabel: account ? (isArbitro ? "Árbitro" : "Apostador") : null,
    isWrongNetwork,
    isConnecting,
    walletError,
    connect,
    disconnect,
    switchToLocalNetwork,
    refreshBalance,
  };
}
