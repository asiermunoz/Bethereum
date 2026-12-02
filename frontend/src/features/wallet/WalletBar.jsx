import React, { useEffect, useRef, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import styles from "./WalletBar.module.css";

export function WalletBar({ wallet, onToggleNav, navOpen }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleSelectAccount = async (address) => {
    setMenuOpen(false);
    await wallet.selectKnownAccount(address);
  };

  const handleOpenPicker = async () => {
    setMenuOpen(false);
    await wallet.requestAccountPicker();
  };

  const handleDisconnect = async () => {
    setMenuOpen(false);
    await wallet.disconnect();
  };

  const handleClearHistory = () => {
    wallet.clearKnownAccounts();
  };

  const hasSavedAccounts = wallet.accountOptions && wallet.accountOptions.length > 0;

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

      <div className={styles.controls} ref={menuContainerRef}>
        {!wallet.account ? (
          <div className={styles.disconnectedCluster}>
            <Button onClick={wallet.connect} disabled={wallet.isConnecting}>
              {wallet.isConnecting ? "Conectando..." : "Conectar MetaMask"}
            </Button>

            {hasSavedAccounts && (
              <div className={styles.dropdownWrapper}>
                <Button
                  variant="secondary"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Cuentas guardadas"
                >
                  Cuentas ({wallet.accountOptions.length}) ▾
                </Button>
                {menuOpen && (
                  <AccountMenu
                    wallet={wallet}
                    onSelectAccount={handleSelectAccount}
                    onOpenPicker={handleOpenPicker}
                    onDisconnect={handleDisconnect}
                    onClearHistory={handleClearHistory}
                  />
                )}
              </div>
            )}
          </div>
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

            <div className={styles.dropdownWrapper}>
              <button
                type="button"
                className={styles.accountTrigger}
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                title={wallet.account}
              >
                <span className={`${styles.address} mono`}>{wallet.shortAccount}</span>
                <span className={`${styles.balance} tabular-nums`}>
                  {wallet.balanceEth !== null ? `${wallet.balanceEth} ETH` : "— ETH"}
                </span>
                <span className={styles.caret} aria-hidden="true">
                  ▾
                </span>
              </button>

              {menuOpen && (
                <AccountMenu
                  wallet={wallet}
                  onSelectAccount={handleSelectAccount}
                  onOpenPicker={handleOpenPicker}
                  onDisconnect={handleDisconnect}
                  onClearHistory={handleClearHistory}
                />
              )}
            </div>

            <Button size="sm" variant="ghost" onClick={handleDisconnect}>
              Desconectar
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}

function AccountMenu({
  wallet,
  onSelectAccount,
  onOpenPicker,
  onDisconnect,
  onClearHistory,
}) {
  return (
    <div className={styles.menu} role="menu" aria-label="Selector rápido de cuentas">
      <div className={styles.menuSection}>
        <span className={styles.menuTitle}>Cuentas usadas para pruebas</span>
        <p className={styles.menuHint}>
          Autoriza varias cuentas en MetaMask para cambiar entre ellas con un clic.
        </p>

        <ul className={styles.accountList}>
          {wallet.accountOptions.map((opt) => (
            <li key={opt.address}>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={opt.isCurrent}
                className={`${styles.accountOption} ${opt.isCurrent ? styles.accountOptionActive : ""}`}
                onClick={() => onSelectAccount(opt.address)}
                disabled={wallet.isConnecting}
                title={opt.address}
              >
                <div className={styles.optionTop}>
                  <span className="mono">{opt.shortAddress}</span>
                  <span className={styles.optionRole}>{opt.roleLabel}</span>
                </div>
                <div className={styles.optionBottom}>
                  <span className="tabular-nums">
                    {opt.balanceEth !== null ? `${opt.balanceEth} ETH` : "— ETH"}
                  </span>
                  <span className={styles.optionStatus}>
                    {opt.isCurrent
                      ? "Activa"
                      : opt.isAuthorized
                        ? "Autorizada"
                        : "Elegir en MetaMask"}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.menuActions}>
        <button
          type="button"
          role="menuitem"
          className={styles.menuActionBtn}
          onClick={onOpenPicker}
          disabled={wallet.isConnecting}
        >
          + Autorizar / cambiar cuenta en MetaMask
        </button>

        {wallet.account && (
          <button
            type="button"
            role="menuitem"
            className={`${styles.menuActionBtn} ${styles.menuActionDanger}`}
            onClick={onDisconnect}
          >
            Desconectar cuenta
          </button>
        )}

        {wallet.accountOptions.length > 1 && (
          <button
            type="button"
            role="menuitem"
            className={styles.menuActionMuted}
            onClick={onClearHistory}
          >
            Limpiar historial de cuentas
          </button>
        )}
      </div>
    </div>
  );
}
