import React from "react";
import styles from "./Brand.module.css";

export function Brand() {
  return (
    <div className={styles.brand}>
      <img src="/images/bethereum-mark.svg" alt="" width="25" height="40" />
      <div><strong>Bethereum</strong><span>Red local · ETH de prueba</span></div>
    </div>
  );
}
