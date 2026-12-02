import React from "react";
import styles from "./Alert.module.css";

export function Alert({ tone = "info", title, role = "status", children, className = "" }) {
  return (
    <div
      role={role}
      aria-live={role === "alert" ? "assertive" : "polite"}
      className={`${styles.alert} ${styles[tone]} ${className}`.trim()}
    >
      {title && <strong className={styles.title}>{title}</strong>}
      <div className={styles.body}>{children}</div>
    </div>
  );
}
