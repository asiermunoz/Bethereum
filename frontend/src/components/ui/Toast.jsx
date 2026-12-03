import React, { useState } from "react";
import { Icon } from "./Icon";
import styles from "./Toast.module.css";

const icons = { progress: "clock", success: "check", error: "warning" };

export function Toast({ title, children, tone, pending = false, onDismiss }) {
  const [closing, setClosing] = useState(false);
  return (
    <div
      className={`${styles.toast} ${styles[tone]} ${closing ? styles.leaving : ""}`}
      onAnimationEnd={event => {
        if (closing && event.target === event.currentTarget) onDismiss?.();
      }}
    >
      <span className={styles.indicator} aria-hidden="true">
        {pending ? <span className={styles.spinner} /> : <Icon name={icons[tone]} />}
      </span>
      <div role={tone === "error" ? "alert" : "status"} className={styles.content}>
        <strong>{title}</strong>
        {children}
      </div>
      {onDismiss && (
        <button type="button" onClick={() => setClosing(true)} aria-label="Cerrar notificación" className={styles.close}>
          <Icon name="close" size={15} />
        </button>
      )}
    </div>
  );
}
