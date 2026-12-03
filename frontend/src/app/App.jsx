import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "../components/ui/Alert";
import { Sidebar } from "./Sidebar";
import { AdminPanel } from "../features/events/AdminPanel";
import { EventDetail } from "../features/events/EventDetail";
import { EventList } from "../features/events/EventList";
import { EventSearch } from "../features/events/EventSearch";
import { BetHistory } from "../features/history/BetHistory";
import { TxStatusBanner } from "../features/events/TxStatusBanner";
import { useEvents } from "../features/events/useEvents";
import { WalletBar } from "../features/wallet/WalletBar";
import { useWallet } from "../features/wallet/useWallet";
import { createReadContract, createReadProvider } from "../lib/ethereum/contract";
import { getLocalRpcUrl } from "../lib/ethereum/deployment";
import { DashboardAside } from "./DashboardAside";
import styles from "./App.module.css";

const backLabels = {
  events: "Volver a eventos",
  history: "Volver a mis apuestas",
  admin: "Volver a administración",
};

export function App({ deployment }) {
  const [view, setView] = useState("events");
  const [detailOrigin, setDetailOrigin] = useState("events");
  const [navOpen, setNavOpen] = useState(false);
  const closeNavigation = useCallback(() => setNavOpen(false), []);
  const [listing, setListing] = useState({ filter: "all", query: "" });
  const [arbitroAddress, setArbitroAddress] = useState(null);
  const viewRef = useRef(null);
  const shouldFocusView = useRef(false);

  const readProvider = useMemo(
    () => createReadProvider(getLocalRpcUrl(), deployment.chainId),
    [deployment.chainId],
  );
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

  const isDetail = view === "detail";
  const isEvents = view === "events";
  const viewKey = isDetail ? `detail-${eventsState.selectedEventId}` : view;
  const wideLayout = view === "admin" || isDetail;
  useEffect(() => {
    if (shouldFocusView.current) viewRef.current?.focus({ preventScroll: true });
    shouldFocusView.current = false;
  }, [viewKey]);

  const handleSelectEvent = (id) => {
    shouldFocusView.current = true;
    setDetailOrigin(view);
    eventsState.setSelectedEventId(id);
    setView("detail");
    setNavOpen(false);
    window.scrollTo(0, 0);
  };

  const handleNavigate = (nextView) => {
    shouldFocusView.current = nextView !== view;
    setView(nextView);
    setNavOpen(false);
    window.scrollTo(0, 0);
  };

  const handleSearch = query => {
    setListing(previous => ({ query, filter: view === "events" ? previous.filter : "all" }));
    if (view !== "events") {
      setView("events");
      setNavOpen(false);
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className={`${styles.shell} ${isDetail ? styles.terminalShell : ""}`}>
      <Sidebar view={isDetail ? detailOrigin : view} isArbitro={wallet.isArbitro} address={deployment.address}
        open={navOpen} onClose={closeNavigation} onNavigate={handleNavigate} />
      <WalletBar
        wallet={wallet}
        navOpen={navOpen}
        search={<EventSearch query={listing.query} onChangeQuery={handleSearch} />}
        onToggleNav={() => setNavOpen((prev) => !prev)}
      />

      <div className={`${styles.layout} ${wideLayout ? styles.wideLayout : ""} ${isEvents ? styles.eventsLayout : ""}`}>
        <main className={styles.main} id="main-content">
          {wallet.walletError && (
            <Alert tone="error" role="alert" title="Aviso de billetera">
              {wallet.walletError}
            </Alert>
          )}

          {wallet.isWrongNetwork && (
            <Alert tone="warning" title="Red de MetaMask incorrecta">
              Estás en la red {wallet.chainId}. Usa «Cambiar a red {wallet.expectedChainId}» en la barra superior para continuar.
            </Alert>
          )}

          <div className={styles.view} key={viewKey} ref={viewRef} tabIndex={-1}>
            {view === "events" && (
              <EventList
                eventos={eventsState.eventos}
                chainTimestamp={eventsState.chainTimestamp}
                loading={eventsState.loadingEventos}
                refreshing={eventsState.refreshingEventos}
                error={eventsState.loadError}
                onRefresh={eventsState.refreshEventos}
                onSelectEvent={handleSelectEvent}
                isArbitro={wallet.isArbitro}
                onGoAdmin={() => handleNavigate("admin")}
                listing={listing}
                onChangeListing={setListing}
              />
            )}
            {view === "detail" && (
              <EventDetail
                evento={selectedEvent}
                chainTimestamp={eventsState.chainTimestamp}
                readContract={readContract}
                readProvider={readProvider}
                blockNumber={eventsState.blockNumber}
                userEventState={eventsState.userEventState}
                loadingUserState={eventsState.loadingUserState}
                userStateError={eventsState.userStateError}
                onRefreshUser={eventsState.refreshUserState}
                wallet={wallet}
                txState={eventsState.txState}
                isTxPending={eventsState.isTxPending}
                onBack={() => handleNavigate(detailOrigin)}
                backLabel={backLabels[detailOrigin]}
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
            {view === "history" && (
              <BetHistory
                events={eventsState.eventos}
                readContract={readContract}
                readProvider={readProvider}
                blockNumber={eventsState.blockNumber}
                wallet={wallet}
                onSelectEvent={handleSelectEvent}
                onGoEvents={() => handleNavigate("events")}
              />
            )}
          </div>
        </main>
        {!wideLayout && (
          <DashboardAside
            events={eventsState.eventos}
            chainTimestamp={eventsState.chainTimestamp}
            loading={eventsState.loadingEventos || Boolean(eventsState.loadError && !eventsState.eventos.length)}
            recentTxs={eventsState.recentTxs}
            expanded={isEvents}
          />
        )}
      </div>
      <TxStatusBanner txState={eventsState.txState} onDismiss={eventsState.clearTxState} />
    </div>
  );
}
