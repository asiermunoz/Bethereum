import React from "react";
import styles from "./Badge.module.css";

export function Badge({ tone = "neutral", children, className = "" }) {
  return (
    <span className={`${styles.badge} ${styles[tone]} ${className}`.trim()}>
      <span className={styles.dot} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}
