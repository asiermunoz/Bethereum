import React from "react";
import styles from "./Card.module.css";

export function Card({ raised = false, className = "", children, ...props }) {
  return (
    <section
      className={`${styles.card} ${raised ? styles.raised : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </section>
  );
}
