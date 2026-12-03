import { useEffect, useState } from "react";
import { fetchBetHistory } from "../../lib/ethereum/contract";

export function useBetHistory({ contract, readProvider, account, blockNumber }) {
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!account) return;
    let active = true;

    fetchBetHistory(contract, readProvider, account, blockNumber ?? "latest")
      .then(history => {
        if (active) setResult({ account, history });
      })
      .catch(() => {
        if (active) setResult({ account, error: true });
      });

    return () => { active = false; };
  }, [account, blockNumber, contract, readProvider, retry]);

  const current = account && result?.account === account ? result : null;
  return {
    history: current?.history,
    error: Boolean(current?.error),
    loading: Boolean(account && !current),
    reload() {
      setResult(null);
      setRetry(value => value + 1);
    },
  };
}
