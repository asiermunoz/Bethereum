import React from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import styles from "./WalletBar.module.css";

export function WalletBar({ wallet, onToggleNav, navOpen }) {
  return (
    <header className={styles.header}>
      <div className={styles.brandGroup}>
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onToggleNav}
          aria-expanded={navOpen}
          aria-controls="main-navigation"
        >
          Menú
        </button>
        <div className={styles.brand}>
          <span className={styles.logoMark} aria-hidden="true">
            B
          </span>
          <div>
            <span className={styles.brandName}>Bethereum</span>
            <span className={styles.networkHint}>Ethereum Local · Chain {wallet.expectedChainId}</span>
          </div>
        </div>
      </div>

      <div className={styles.controls}>
        {!wallet.account ? (
          <Button onClick={wallet.connect} disabled={wallet.isConnecting}>
            {wallet.isConnecting ? "Conectando..." : "Conectar MetaMask"}
          </Button>
        ) : (
          <div className={styles.accountCluster}>
            {wallet.isWrongNetwork ? (
              <div className={styles.networkAlert}>
                <Badge tone="warning">Red incorrecta ({wallet.chainId})</Badge>
                <Button size="sm" variant="secondary" onClick={wallet.switchToLocalNetwork}>
                  Cambiar a red {wallet.expectedChainId}
                </Button>
              </div>
            ) : (
              <Badge tone="success">Red {wallet.expectedChainId}</Badge>
            )}

            <Badge tone={wallet.isArbitro ? "info" : "neutral"}>{wallet.roleLabel}</Badge>

            <div className={styles.accountInfo}>
              <span className={`${styles.address} mono`} title={wallet.account}>
                {wallet.shortAccount}
              </span>
              <span className={`${styles.balance} tabular-nums`}>
                {wallet.balanceEth !== null ? `${wallet.balanceEth} ETH` : "— ETH"}
              </span>
            </div>

            <Button size="sm" variant="ghost" onClick={wallet.disconnect}>
              Desconectar
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
