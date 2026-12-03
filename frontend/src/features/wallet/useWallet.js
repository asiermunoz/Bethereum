import { useCallback, useEffect, useRef, useState } from "react";
import { LOCAL_NETWORK_PARAMS, getLocalRpcUrl } from "../../lib/ethereum/deployment";
import { formatEth, shortenAddress } from "../../lib/ethereum/format";
import { selectMetaMaskProvider, withTimeout } from "../../lib/ethereum/provider";

const DISCONNECTED_KEY = "bethereum_wallet_disconnected";
const KNOWN_ACCOUNTS_KEY = "bethereum_known_accounts";
const REQUEST_TIMEOUT_MS = 30000;

function readStorage(key, fallback) {
  if (typeof localStorage === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar errores de cuota/modo privado
  }
}

function mergeUniqueAddresses(existing, incoming) {
  const map = new Map();
  for (const addr of [...existing, ...incoming]) {
    if (typeof addr === "string" && addr.startsWith("0x")) {
      const lower = addr.toLowerCase();
      if (!map.has(lower)) {
        map.set(lower, addr);
      }
    }
  }
  return Array.from(map.values());
}

export function useWallet({ deployment, readProvider, arbitroAddress }) {
  const [announcedProviders, setAnnouncedProviders] = useState([]);
  const [ethereum, setEthereum] = useState(() =>
    typeof window !== "undefined" ? selectMetaMaskProvider([], window.ethereum) : null,
  );

  const [account, setAccount] = useState(null);
  const [authorizedAccounts, setAuthorizedAccounts] = useState([]);
  const [knownAccounts, setKnownAccounts] = useState(() => readStorage(KNOWN_ACCOUNTS_KEY, []));
  const [accountBalances, setAccountBalances] = useState({});
  const [chainId, setChainId] = useState(null);
  const [balanceWei, setBalanceWei] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [walletError, setWalletError] = useState(null);

  const expectedChainId = deployment?.chainId ?? 31337;
  const isWrongNetwork = Boolean(account && chainId !== null && chainId !== expectedChainId);
  const isArbitro = Boolean(
    account && arbitroAddress && account.toLowerCase() === arbitroAddress.toLowerCase(),
  );

  const readProviderRef = useRef(readProvider);
  readProviderRef.current = readProvider;

  const accountRef = useRef(account);
  accountRef.current = account;

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const handleAnnounce = (event) => {
      const detail = event?.detail;
      if (!detail?.provider || !detail?.info) return;
      setAnnouncedProviders((prev) => {
        if (prev.some((item) => item.info?.uuid === detail.info.uuid)) {
          return prev;
        }
        return [...prev, detail];
      });
    };

    window.addEventListener("eip6963:announceProvider", handleAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    return () => {
      window.removeEventListener("eip6963:announceProvider", handleAnnounce);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setEthereum(selectMetaMaskProvider(announcedProviders, window.ethereum));
  }, [announcedProviders]);

  const registerKnownAccounts = useCallback((addresses) => {
    if (!addresses || addresses.length === 0) return;
    setKnownAccounts((prev) => {
      const merged = mergeUniqueAddresses(prev, addresses);
      writeStorage(KNOWN_ACCOUNTS_KEY, merged);
      return merged;
    });
  }, []);

  const refreshBalance = useCallback(
    async (targetAccount = accountRef.current) => {
      const provider = readProviderRef.current;
      if (!provider) return;

      if (targetAccount) {
        try {
          const balance = await provider.getBalance(targetAccount);
          setBalanceWei(balance);
          setAccountBalances((prev) => ({
            ...prev,
            [targetAccount.toLowerCase()]: formatEth(balance, 4),
          }));
        } catch {
          setBalanceWei(null);
        }
      } else {
        setBalanceWei(null);
      }

      const allToFetch = mergeUniqueAddresses(
        knownAccounts,
        targetAccount ? [targetAccount] : [],
      );
      if (allToFetch.length > 0) {
        Promise.all(
          allToFetch.map(async (addr) => {
            try {
              const bal = await provider.getBalance(addr);
              return [addr.toLowerCase(), formatEth(bal, 4)];
            } catch {
              return null;
            }
          }),
        ).then((entries) => {
          const nextMap = {};
          for (const entry of entries) {
            if (entry) nextMap[entry[0]] = entry[1];
          }
          if (Object.keys(nextMap).length > 0) {
            setAccountBalances((prev) => ({ ...prev, ...nextMap }));
          }
        });
      }
    },
    [knownAccounts],
  );

  useEffect(() => {
    refreshBalance(account);
  }, [account, readProvider, refreshBalance]);

  const syncChainId = useCallback(
    async (provider = ethereum) => {
      if (!provider) return null;
      try {
        const hexChainId = await withTimeout(
          provider.request({ method: "eth_chainId" }),
          5000,
          "Tiempo de espera agotado al consultar la red en MetaMask.",
        );
        const parsed = Number.parseInt(hexChainId, 16);
        setChainId(parsed);
        return parsed;
      } catch {
        return null;
      }
    },
    [ethereum],
  );

  const applyAccounts = useCallback(
    async (accounts, preferredAccount = null, provider = ethereum) => {
      const list = Array.isArray(accounts) ? accounts : [];
      setAuthorizedAccounts(list);
      registerKnownAccounts(list);

      let next = null;
      if (list.length > 0) {
        if (
          preferredAccount &&
          list.some((a) => a.toLowerCase() === preferredAccount.toLowerCase())
        ) {
          next = list.find((a) => a.toLowerCase() === preferredAccount.toLowerCase());
        } else if (
          accountRef.current &&
          list.some((a) => a.toLowerCase() === accountRef.current.toLowerCase())
        ) {
          next = list.find((a) => a.toLowerCase() === accountRef.current.toLowerCase());
        } else {
          next = list[0];
        }
      }

      setAccount(next);
      if (next) {
        await syncChainId(provider);
      } else {
        setBalanceWei(null);
      }
      return next;
    },
    [ethereum, registerKnownAccounts, syncChainId],
  );

  useEffect(() => {
    if (!ethereum) {
      setAccount(null);
      setAuthorizedAccounts([]);
      setChainId(null);
      setBalanceWei(null);
      return undefined;
    }

    let mounted = true;
    const wasDisconnected =
      typeof localStorage !== "undefined" && localStorage.getItem(DISCONNECTED_KEY) === "1";

    if (!wasDisconnected) {
      withTimeout(
        ethereum.request({ method: "eth_accounts" }),
        5000,
        "Tiempo de espera agotado al consultar cuentas.",
      )
        .then((accounts) => {
          if (mounted) return applyAccounts(accounts, null, ethereum);
          return undefined;
        })
        .catch(() => {});
    } else {
      syncChainId(ethereum);
    }

    const handleAccountsChanged = (accounts) => {
      if (accounts && accounts.length > 0 && typeof localStorage !== "undefined") {
        localStorage.removeItem(DISCONNECTED_KEY);
      }
      setWalletError(null);
      // Cuando MetaMask cambia de cuenta explícitamente, tomar accounts[0]
      const list = Array.isArray(accounts) ? accounts : [];
      setAuthorizedAccounts(list);
      registerKnownAccounts(list);
      const next = list[0] || null;
      setAccount(next);
      if (next) {
        syncChainId(ethereum);
      } else {
        setBalanceWei(null);
      }
    };

    const handleChainChanged = (hexChainId) => {
      const parsed = Number.parseInt(hexChainId, 16);
      setChainId(parsed);
      setWalletError(null);
    };

    ethereum.on?.("accountsChanged", handleAccountsChanged);
    ethereum.on?.("chainChanged", handleChainChanged);

    return () => {
      mounted = false;
      ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [applyAccounts, ethereum, registerKnownAccounts, syncChainId]);

  const handleWalletError = (err, fallbackMessage) => {
    if (err?.code === 4001) {
      setWalletError("Conexión cancelada en MetaMask por el usuario.");
    } else if (err?.code === -32002) {
      setWalletError(
        "Ya hay una solicitud de conexión abierta en MetaMask. Abre el icono de MetaMask en tu navegador para aprobarla.",
      );
    } else {
      setWalletError(err?.code === "WALLET_TIMEOUT" ? err.message : fallbackMessage);
    }
  };

  const connect = useCallback(async () => {
    if (!ethereum) {
      setWalletError(
        "MetaMask no está disponible en este navegador. Abre Bethereum en un navegador con la extensión habilitada.",
      );
      return;
    }

    setIsConnecting(true);
    setWalletError(null);
    try {
      const wasDisconnected =
        typeof localStorage !== "undefined" && localStorage.getItem(DISCONNECTED_KEY) === "1";
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(DISCONNECTED_KEY);
      }

      if (wasDisconnected) {
        try {
          await withTimeout(
            ethereum.request({
              method: "wallet_requestPermissions",
              params: [{ eth_accounts: {} }],
            }),
            REQUEST_TIMEOUT_MS,
            "MetaMask no respondió a tiempo. Haz clic en el icono de MetaMask para desbloquearlo o aprobar la conexión.",
          );
        } catch (permErr) {
          if (permErr?.code === 4001 || permErr?.code === -32002 || permErr?.code === "WALLET_TIMEOUT") {
            throw permErr;
          }
          // Fallback si el proveedor no implementa wallet_requestPermissions
        }
      }

      const accounts = await withTimeout(
        ethereum.request({ method: "eth_requestAccounts" }),
        REQUEST_TIMEOUT_MS,
        "MetaMask no respondió a tiempo. Haz clic en el icono de MetaMask en la barra de tu navegador para desbloquearlo o aprobar la conexión.",
      );
      await applyAccounts(accounts, null, ethereum);
    } catch (err) {
      handleWalletError(err, "No se pudo conectar la billetera MetaMask.");
    } finally {
      setIsConnecting(false);
    }
  }, [applyAccounts, ethereum]);

  const requestAccountPicker = useCallback(
    async (preferredAccount = null) => {
      if (!ethereum) {
        setWalletError("No se detectó MetaMask activo en este navegador.");
        return;
      }

      setIsConnecting(true);
      setWalletError(null);
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.removeItem(DISCONNECTED_KEY);
        }
        try {
          await withTimeout(
            ethereum.request({
              method: "wallet_requestPermissions",
              params: [{ eth_accounts: {} }],
            }),
            REQUEST_TIMEOUT_MS,
            "MetaMask no respondió a tiempo. Abre el icono de MetaMask para seleccionar una cuenta.",
          );
        } catch (permErr) {
          if (permErr?.code === 4001 || permErr?.code === -32002 || permErr?.code === "WALLET_TIMEOUT") {
            throw permErr;
          }
        }

        const accounts = await withTimeout(
          ethereum.request({ method: "eth_requestAccounts" }),
          REQUEST_TIMEOUT_MS,
          "MetaMask no respondió a tiempo al obtener las cuentas autorizadas.",
        );
        await applyAccounts(accounts, preferredAccount, ethereum);
      } catch (err) {
        handleWalletError(err, "No se pudo abrir el selector de cuentas en MetaMask.");
      } finally {
        setIsConnecting(false);
      }
    },
    [applyAccounts, ethereum],
  );

  const selectKnownAccount = useCallback(
    async (targetAddress) => {
      if (!ethereum || !targetAddress) return;
      setWalletError(null);

      try {
        const currentAuthorized = await withTimeout(
          ethereum.request({ method: "eth_accounts" }),
          5000,
          "Tiempo de espera agotado al verificar permisos en MetaMask.",
        );

        const match = (currentAuthorized || []).find(
          (addr) => addr.toLowerCase() === targetAddress.toLowerCase(),
        );

        if (match && accountRef.current) {
          setAuthorizedAccounts(currentAuthorized);
          setAccount(match);
          await syncChainId(ethereum);
          return;
        }
      } catch {
        // Continuar abriendo el selector
      }

      await requestAccountPicker(targetAddress);
    },
    [ethereum, requestAccountPicker, syncChainId],
  );

  const disconnect = useCallback(async () => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(DISCONNECTED_KEY, "1");
    }
    setAccount(null);
    setAuthorizedAccounts([]);
    setBalanceWei(null);
    setWalletError(null);

    if (ethereum) {
      try {
        await ethereum.request({
          method: "wallet_revokePermissions",
          params: [{ eth_accounts: {} }],
        });
      } catch {
        // Algunos proveedores/versiones no implementan wallet_revokePermissions
      }
    }
  }, [ethereum]);

  const clearKnownAccounts = useCallback(() => {
    const kept = accountRef.current ? [accountRef.current] : [];
    setKnownAccounts(kept);
    writeStorage(KNOWN_ACCOUNTS_KEY, kept);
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
          setWalletError(addErr?.code === 4001
            ? "Cancelaste la solicitud para agregar Ethereum local en MetaMask."
            : "No pudimos agregar Ethereum local. Verifica que Anvil esté activo y vuelve a intentarlo.");
        }
      } else if (err?.code === 4001) {
        setWalletError("Cambio de red cancelado en MetaMask.");
      } else {
        setWalletError("No pudimos cambiar a Ethereum local. Abre el selector de redes en MetaMask y elige la red 31337.");
      }
    }
  }, [ethereum, expectedChainId]);

  const accountOptions = mergeUniqueAddresses(knownAccounts, authorizedAccounts).map((addr) => {
    const lower = addr.toLowerCase();
    const isCurrent = Boolean(account && account.toLowerCase() === lower);
    const isAuthorized = authorizedAccounts.some((a) => a.toLowerCase() === lower);
    const isOwner = Boolean(arbitroAddress && arbitroAddress.toLowerCase() === lower);
    return {
      address: addr,
      shortAddress: shortenAddress(addr),
      roleLabel: isOwner ? "Árbitro" : "Apostador",
      isArbitro: isOwner,
      isCurrent,
      isAuthorized,
      balanceEth: accountBalances[lower] ?? null,
    };
  });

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
    accountOptions,
    connect,
    requestAccountPicker,
    selectKnownAccount,
    clearKnownAccounts,
    disconnect,
    switchToLocalNetwork,
    refreshBalance,
  };
}
