import React from "react";
import { Icon } from "../../components/ui/Icon";
import styles from "./EventSearch.module.css";

export function EventSearch({ query, onChangeQuery, label = "Buscar encuentros" }) {
  return (
    <div className={styles.search}>
      <Icon name="search" size={17} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={query}
        onChange={event => onChangeQuery(event.target.value)}
      />
    </div>
  );
}
