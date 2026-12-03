import React, { useState } from "react";
import styles from "./TeamIdentity.module.css";

const shirts = new Map([
  ["real madrid", "madrid"],
  ["real madrid cf", "madrid"],
  ["barcelona", "barcelona"],
  ["fc barcelona", "barcelona"],
  ["lakers", "lakers"],
  ["la lakers", "lakers"],
  ["los angeles lakers", "lakers"],
  ["celtics", "celtics"],
  ["boston celtics", "celtics"],
  ["argentina", "argentina"],
  ["brasil", "brasil"],
  ["brazil", "brasil"],
]);

export function TeamIdentity({ name, prominent = false, stacked = false }) {
  const [failedShirt, setFailedShirt] = useState(null);
  const words = name.trim().split(/\s+/);
  const initials = words.length > 1 ? words[0][0] + words[1][0] : Array.from(name.trim()).slice(0, 2).join("");
  const key = name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const shirt = shirts.get(key);

  return (
    <span className={`${styles.identity} ${prominent ? styles.prominent : ""} ${stacked ? styles.stacked : ""}`}>
      <span className={styles.avatar} aria-hidden="true">
        {shirt && shirt !== failedShirt ? (
          <img src={`/images/teams/${shirt}.webp`} alt="" decoding="async" onError={() => setFailedShirt(shirt)} />
        ) : (
          <span>{initials.toLocaleUpperCase("es")}</span>
        )}
      </span>
      <strong className={styles.name}>{name}</strong>
    </span>
  );
}
