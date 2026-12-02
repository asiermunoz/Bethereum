import React, { useEffect, useMemo, useState } from "react";
import { Alert } from "../components/ui/Alert";
import { Card } from "../components/ui/Card";
import { AdminPanel } from "../features/events/AdminPanel";
import { EventDetail } from "../features/events/EventDetail";
import { EventList } from "../features/events/EventList";
import { TxStatusBanner } from "../features/events/TxStatusBanner";
import { useEvents } from "../features/events/useEvents";
import { WalletBar } from "../features/wallet/WalletBar";
import { useWallet } from "../features/wallet/useWallet";
import { createReadContract, createReadProvider } from "../lib/ethereum/contract";
import { getLocalRpcUrl } from "../lib/ethereum/deployment";
import { shortenAddress, shortenHash } from "../lib/ethereum/format";
import { getOtterscanAddressUrl, getOtterscanTxUrl } from "../lib/ethereum/otterscan";
import styles from "./App.module.css";

export function App({ deployment }) {
  const [view, setView] = useState("events"); // events | detail | admin
  const [navOpen, setNavOpen] = useState(false);
  const [arbitroAddress, setArbitroAddress] = useState(null);

  const readProvider = useMemo(() => createReadProvider(getLocalRpcUrl()), []);
  const readContract = useMemo(
    () => createReadContract(deployment, readProvider),
    [deployment, readProvider],
  );

  useEffect(() => {
    let active = true;
    readContract
      .owner()
      .then((ownerAddr) => {
        if (active) setArbitroAddress(ownerAddr);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [readContract]);

  const wallet = useWallet({
    deployment,
    readProvider,
    arbitroAddress,
  });

  const eventsState = useEvents({
    deployment,
    readContract,
    readProvider,
    wallet,
  });

  useEffect(() => {
    if (view === "admin" && !wallet.isArbitro) {
      setView("events");
    }
  }, [view, wallet.isArbitro]);

  const selectedEvent = useMemo(
    () => eventsState.eventos.find((ev) => ev.id === eventsState.selectedEventId) || null,
    [eventsState.eventos, eventsState.selectedEventId],
  );

  const handleSelectEvent = (id) => {
    eventsState.setSelectedEventId(id);
    setView("detail");
    setNavOpen(false);
  };

  const handleNavigate = (nextView) => {
    setView(nextView);
    setNavOpen(false);
  };

  const contractOtterscanUrl = getOtterscanAddressUrl(deployment.address);

  return (
    <div className={styles.shell}>
      <div className={styles.ambientGlow} aria-hidden="true" />

      <WalletBar
        wallet={wallet}
        navOpen={navOpen}
        onToggleNav={() => setNavOpen((prev) => !prev)}
      />

      <div className={styles.layout}>
        <aside
          id="main-navigation"
          className={`${styles.sidebar} ${navOpen ? styles.sidebarOpen : ""}`}
        >
          <nav aria-label="Navegación principal" className={styles.navList}>
            <button
              type="button"
              onClick={() => handleNavigate("events")}
              className={`${styles.navItem} ${view === "events" || view === "detail" ? styles.navActive : ""}`}
            >
              Eventos
            </button>

            {wallet.isArbitro && (
              <button
                type="button"
                onClick={() => handleNavigate("admin")}
                className={`${styles.navItem} ${view === "admin" ? styles.navActive : ""}`}
              >
                Administración
              </button>
            )}
          </nav>

          <Card className={styles.contractBox}>
            <span className={styles.contractLabel}>Smart Contract</span>
            <code className={`${styles.contractAddr} mono`} title={deployment.address}>
              {shortenAddress(deployment.address)}
            </code>
            {contractOtterscanUrl && (
              <a
                href={contractOtterscanUrl}
                target="_blank"
                rel="noreferrer"
                className={styles.otterLink}
              >
                Ver contrato en Otterscan
              </a>
            )}
          </Card>

          {eventsState.recentTxs.length > 0 && (
            <Card className={styles.txHistory}>
              <span className={styles.contractLabel}>Transacciones recientes</span>
              <ul className={styles.txList}>
                {eventsState.recentTxs.slice(0, 5).map((tx) => (
                  <li key={tx.hash} className={styles.txItem}>
                    <span className={styles.txName}>{tx.label}</span>
                    <a
                      href={getOtterscanTxUrl(tx.hash)}
                      target="_blank"
                      rel="noreferrer"
                      className={`${styles.otterLink} mono`}
                    >
                      {shortenHash(tx.hash)} · Otterscan
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>

        <main className={styles.main}>
          {!wallet.hasMetaMask && (
            <Alert tone="warning" title="MetaMask no detectado">
              Puedes consultar los eventos y pozos en modo lectura, pero necesitas tener MetaMask habilitado (si usas otra extensión como Phantom, desactívala para este sitio) para firmar apuestas, cobros o acciones de árbitro.
            </Alert>
          )}

          {wallet.hasMetaMask && !wallet.account && (
            <Alert tone="info" title="Billetera desconectada">
              Conecta tu cuenta de MetaMask en la barra superior para apostar, consultar tu saldo o reclamar premios.
            </Alert>
          )}

          {wallet.walletError && (
            <Alert tone="error" role="alert" title="Aviso de billetera">
              {wallet.walletError}
            </Alert>
          )}

          {wallet.isWrongNetwork && (
            <Alert tone="warning" title="Red de MetaMask incorrecta">
              Estás conectado a la red {wallet.chainId}. Cambia a Ethereum Local (Chain ID {wallet.expectedChainId}) antes de firmar cualquier operación.
            </Alert>
          )}

          <TxStatusBanner txState={eventsState.txState} onDismiss={eventsState.clearTxState} />

          {view === "events" && (
            <EventList
              eventos={eventsState.eventos}
              chainTimestamp={eventsState.chainTimestamp}
              loading={eventsState.loadingEventos}
              error={eventsState.loadError}
              onRefresh={eventsState.refreshEventos}
              onSelectEvent={handleSelectEvent}
              isArbitro={wallet.isArbitro}
              onGoAdmin={() => handleNavigate("admin")}
            />
          )}

          {view === "detail" && (
            <EventDetail
              evento={selectedEvent}
              chainTimestamp={eventsState.chainTimestamp}
              userEventState={eventsState.userEventState}
              loadingUserState={eventsState.loadingUserState}
              wallet={wallet}
              txState={eventsState.txState}
              isTxPending={eventsState.isTxPending}
              onBack={() => handleNavigate("events")}
              onBet={eventsState.apostar}
              onCloseBetting={eventsState.cerrarApuestas}
              onResolve={eventsState.resolverEvento}
              onCancel={eventsState.cancelarEvento}
              onClaim={eventsState.reclamarPremio}
            />
          )}

          {view === "admin" && (
            <AdminPanel
              wallet={wallet}
              eventos={eventsState.eventos}
              chainTimestamp={eventsState.chainTimestamp}
              txState={eventsState.txState}
              isTxPending={eventsState.isTxPending}
              onCreateEvent={eventsState.crearEvento}
              onSelectEvent={handleSelectEvent}
            />
          )}
        </main>
      </div>
    </div>
  );
}
