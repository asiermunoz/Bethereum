import React from "react";
import styles from "./Field.module.css";

export function Field({ id, label, hint, error, children }) {
  const feedbackId = hint || error ? `${id}-feedback` : undefined;
  const input = React.cloneElement(children, {
    "aria-describedby": [children.props["aria-describedby"], feedbackId].filter(Boolean).join(" ") || undefined,
    "aria-invalid": error ? true : children.props["aria-invalid"],
  });
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {input}
      {hint && !error && <p className={styles.hint} id={feedbackId}>{hint}</p>}
      {error && (
        <p className={styles.error} id={feedbackId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
