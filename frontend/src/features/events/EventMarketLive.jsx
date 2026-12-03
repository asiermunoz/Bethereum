import React, { useEffect, useId, useMemo, useState } from "react";
import { Button } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { fetchEventBets } from "../../lib/ethereum/contract";
import { formatEth, formatTimestamp } from "../../lib/ethereum/format";
import { EventBetTape } from "./EventBetTape";
import styles from "./EventMarketLive.module.css";

const PLOT_WIDTH = 600;
const PLOT_HEIGHT = 180;
const INSET = 6;
const PLOT_END = PLOT_WIDTH - INSET;
const Y_STEPS = [4, 3, 2, 1, 0];
const ETH = 10n ** 18n;

function accumulateBets(bets) {
  let a = 0n;
  let b = 0n;
  return [{ a, b }, ...bets.map(bet => {
    if (bet.option === 1) a += bet.amount;
    else b += bet.amount;
    return { a, b };
  })];
}

function formatAxis(wei) {
  const eth = Number(formatEth(wei, 18));
  if (eth > 0 && eth < 0.0001) return eth.toExponential(1);
  return eth.toLocaleString("es-ES", { notation: "compact", maximumFractionDigits: 4 });
}

function PoolChart({ bets, evento, selected, onSelect, live }) {
  const fillId = useId();
  const points = useMemo(() => accumulateBets(bets), [bets]);
  const count = bets.length;
  const latest = points[count];
  const max = latest.a > latest.b ? latest.a : latest.b;
  const scale = max || ETH;
  const current = points[selected];
  const lastStep = PLOT_END - 24;
  const x = index => INSET + index / Math.max(1, count) * (lastStep - INSET);
  const y = amount => PLOT_HEIGHT - INSET
    - Number(amount * 10_000n / scale) / 10_000 * (PLOT_HEIGHT - INSET * 2);
  const series = [
    { key: "a", name: evento.opcionA, tone: styles.seriesA },
    { key: "b", name: evento.opcionB, tone: styles.seriesB },
  ].map(line => ({
    ...line,
    path: points.map((point, index) => index
      ? `H${x(index)}V${y(point[line.key])}`
      : `M${x(0)},${y(0n)}`).join(" ") + `H${PLOT_END}`,
  }));
  const cursorLabel = selected === 0
    ? "Antes de la primera apuesta"
    : `Apuesta ${selected} de ${count} · ${formatTimestamp(bets[selected - 1].timestamp)}`;

  return (
    <figure className={styles.chart}>
      <div className={styles.chartToolbar}>
        <div className={styles.legend} aria-live="polite">
          {series.map(({ key, name, tone }) => (
            <div key={key} className={tone}>
              <span className={styles.legendName}><i aria-hidden="true" />{name}</span>
              <strong className="tabular-nums">{formatEth(current[key], 18)} <small>ETH</small></strong>
            </div>
          ))}
        </div>
        {selected < count && (
          <Button variant="ghost" size="sm" className={styles.latestButton} onClick={() => onSelect(count)}>
            Última apuesta
          </Button>
        )}
      </div>
      <div className={styles.plot}>
        <div className={styles.axis} aria-hidden="true">
          {Y_STEPS.map(step => {
            const amount = scale * BigInt(step) / 4n;
            const top = INSET + (4 - step) * (PLOT_HEIGHT - INSET * 2) / 4;
            return <span key={step} style={{ top: `${top / PLOT_HEIGHT * 100}%` }}>{formatAxis(amount)}</span>;
          })}
        </div>
        <svg viewBox={`0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={fillId} x2="0" y2="1" gradientUnits="objectBoundingBox">
              <stop stopColor="var(--color-primary)" stopOpacity=".20" />
              <stop offset="1" stopColor="var(--color-primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Y_STEPS.map(step => {
            const row = INSET + (4 - step) * (PLOT_HEIGHT - INSET * 2) / 4;
            return <line key={step} className={styles.guide} x1="0" x2={PLOT_WIDTH} y1={row} y2={row} />;
          })}
          {Array.from({ length: 9 }, (_, index) => index * PLOT_WIDTH / 8).map(column => (
            <line key={column} className={styles.guide} x1={column} x2={column} y1="0" y2={PLOT_HEIGHT} />
          ))}
          <path fill={`url(#${fillId})`} d={`${series[0].path} V${y(0n)} Z`} />
          {series.map(({ key, path, tone }) => (
            <path key={key} className={`${styles.line} ${tone}`} d={path} />
          ))}
          {count > 0 && <line className={styles.cursor} x1={x(selected)} x2={x(selected)} y1={INSET} y2={PLOT_HEIGHT - INSET} />}
          {count > 0 && series.map(({ key, tone }) => (
            <path key={key} className={`${styles.dot} ${tone}`} d={`M${x(selected)},${y(current[key])}h.01`} />
          ))}
        </svg>
        {count === 0 && (
          <div className={styles.empty} role="status">
            <Icon name="activity" size={24} />
            <strong>El pozo comienza en 0 ETH</strong>
            <span>{live ? "La primera apuesta confirmada aparecerá aquí." : "El encuentro terminó sin apuestas confirmadas."}</span>
          </div>
        )}
      </div>
      <figcaption>
        {count > 0 && <input
          type="range"
          min="0"
          max={count}
          value={selected}
          onChange={event => onSelect(Number(event.target.value))}
          aria-label="Explorar el pozo por apuesta confirmada"
          aria-valuetext={cursorLabel}
        />}
        <div className={styles.chartTimes}>
          <span>Inicio</span>
          <span aria-live="polite">{count ? cursorLabel : "0 apuestas confirmadas"}</span>
        </div>
      </figcaption>
    </figure>
  );
}

export function EventMarketLive({ evento, live, readContract, readProvider, blockNumber }) {
  const [bets, setBets] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [requestedPoint, setRequestedPoint] = useState(null);

  useEffect(() => {
    let active = true;
    fetchEventBets(readContract, readProvider, evento.id, blockNumber ?? "latest")
      .then(records => {
        if (!active) return;
        setBets(records);
        setFailed(false);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, [readContract, readProvider, evento.id, blockNumber, attempt]);

  const count = bets?.length ?? 0;
  const selected = Math.min(requestedPoint ?? count, count);
  const selectPoint = point => setRequestedPoint(point === count ? null : point);

  return (
    <div className={styles.market}>
      <section className={`${styles.panel} ${styles.chartPanel}`} aria-labelledby="pool-chart-title">
        <header className={styles.panelHeader}>
          <div>
            <h2 id="pool-chart-title">Evolución del pozo</h2>
            <p>ETH acumulado por equipo</p>
          </div>
          <span className={`${styles.signal} ${live && bets && !failed ? styles.live : ""}`}>
            {failed ? "Sin actualizar" : !bets ? "Consultando" : live ? "En vivo" : "Histórico"}
          </span>
        </header>
        {failed && (
          <div className={styles.notice} role="status">
            <span>{bets ? "Mostrando la última lectura. No se pudo actualizar la actividad." : "No se pudieron cargar las apuestas del encuentro."}</span>
            <Button size="sm" variant="secondary" onClick={() => setAttempt(value => value + 1)}>Reintentar</Button>
          </div>
        )}
        {bets && <PoolChart bets={bets} evento={evento} selected={selected} onSelect={selectPoint} live={live} />}
        {!bets && !failed && <div className={styles.loading} role="status">Consultando apuestas confirmadas…</div>}
      </section>
      <EventBetTape bets={bets} evento={evento} live={live} failed={failed} selected={selected} onSelect={selectPoint} />
    </div>
  );
}
