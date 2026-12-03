import React, { useEffect, useRef } from "react";
import { Brand } from "../components/ui/Brand";
import { Icon } from "../components/ui/Icon";
import { shortenAddress } from "../lib/ethereum/format";
import { getOtterscanAddressUrl } from "../lib/ethereum/otterscan";
import styles from "./Sidebar.module.css";

const destinations = [
  { view: "events", name: "Eventos", icon: "grid" },
  { view: "history", name: "Mis apuestas", icon: "history" },
  { view: "admin", name: "Administración", icon: "shield" },
];

export function Sidebar({ view, isArbitro, address, open, onClose, onNavigate }) {
  const drawer = useRef(null);

  useEffect(() => {
    if (!open) return;
    const dialog = drawer.current;
    const desktop = window.matchMedia("(min-width: 901px)");
    if (desktop.matches) { onClose(); return; }
    const closeOnDesktop = event => { if (event.matches) onClose(); };
    dialog.showModal();
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      dialog.close();
    };
  }, [open, onClose]);

  const nav = (
    <nav aria-label="Navegación principal" className={styles.nav}>
      {destinations.filter(item => item.view !== "admin" || isArbitro).map(item => (
        <button key={item.view} type="button" aria-current={view === item.view ? "page" : undefined} onClick={() => onNavigate(item.view)}>
          <Icon name={item.icon} size={20} /> {item.name}
        </button>
      ))}
    </nav>
  );
  const contractLink = (
    <a className={styles.contract} href={getOtterscanAddressUrl(address)} target="_blank" rel="noreferrer">
      <span>Contrato local<code>{shortenAddress(address)}</code></span><Icon name="external" size={16} />
    </a>
  );

  return (
    <>
      <aside className={styles.sidebar}>
        <div className={styles.brandRow}><Brand /></div>
        {nav}
        {contractLink}
      </aside>
      <dialog id="mobile-navigation" aria-label="Menú lateral" ref={drawer} className={styles.drawer}
        onCancel={event => { event.preventDefault(); onClose(); }}
        onClick={event => {
          if (event.target !== drawer.current) return;
          const box = drawer.current.getBoundingClientRect();
          if (event.clientX > box.right || event.clientY > box.bottom) onClose();
        }}>
        <div className={styles.brandRow}>
          <Brand />
          <button className={styles.close} type="button" aria-label="Cerrar menú" onClick={onClose}><Icon name="close" /></button>
        </div>
        {nav}
        {contractLink}
      </dialog>
    </>
  );
}
