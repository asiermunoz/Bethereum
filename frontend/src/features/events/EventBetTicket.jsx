import React, { useState } from "react";
import { parseEther } from "ethers";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { Icon } from "../../components/ui/Icon";
import { formatEth } from "../../lib/ethereum/format";
import styles from "./EventDetail.module.css";

const stakePresets = ["0,5", "1", "2"];

function getStake(input) {
  const normalized = input.trim().replace(",", ".");
  if (!/^(\d+(\.\d{0,18})?|\.\d{1,18})$/.test(normalized)) return null;
  try {
    const wei = parseEther(normalized);
    return wei > 0n ? { wei, normalized } : null;
  } catch {
    return null;
  }
}

export function EventBetTicket({ evento, option, wallet, txState, pending, onBet }) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState(null);
  const stake = getStake(amount);
  const betting = pending && txState.actionKey === `apostar-${evento.id}`;

  function updateAmount(value) {
    setAmount(value);
    setError(null);
  }

  async function submitBet(event) {
    event.preventDefault();
    if (pending || wallet.isWrongNetwork || !wallet.account) return;
    if (!stake) {
      setError("Ingresa un monto mayor que cero con hasta 18 decimales, por ejemplo 0,5 ETH.");
      return;
    }
    if (await onBet({ idEvento: evento.id, opcion: option.num, montoEth: stake.normalized })) {
      updateAmount("");
    }
  }

  return (
    <Card raised className={styles.ticket} aria-labelledby="ticket-title">
      <header><Icon name="wallet" size={20} /><h2 id="ticket-title">Registrar apuesta</h2></header>
      <div className={styles.ticketOption}>
        <span>Tu selección</span>
        <strong>{option.name}</strong>
      </div>
      {!wallet.account ? (
        <Button onClick={wallet.connect} disabled={wallet.isConnecting}>Conectar MetaMask</Button>
      ) : wallet.isWrongNetwork ? (
        <Button variant="secondary" onClick={wallet.switchToLocalNetwork}>Cambiar a red {wallet.expectedChainId}</Button>
      ) : (
        <form onSubmit={submitBet} noValidate>
          <Field
            id="bet-amount"
            label="Monto en ETH"
            hint={wallet.balanceEth === null ? "" : `Saldo disponible: ${wallet.balanceEth} ETH de prueba.`}
            error={error}
          >
            <input
              id="bet-amount"
              type="text"
              inputMode="decimal"
              placeholder="0,5"
              value={amount}
              onChange={event => updateAmount(event.target.value)}
              disabled={pending}
            />
          </Field>
          <div className={styles.quickAmounts} role="group" aria-label="Importes rápidos">
            {stakePresets.map(preset => (
              <Button key={preset} size="sm" variant="secondary" aria-pressed={amount === preset} onClick={() => updateAmount(preset)} disabled={pending}>
                {preset} ETH
              </Button>
            ))}
          </div>
          <div className={styles.projectedPool} aria-live="polite">
            <span>Pozo con tu apuesta</span>
            <strong className="tabular-nums">{stake ? `${formatEth(evento.pozoTotal + stake.wei, 18)} ETH` : "—"}</strong>
          </div>
          <Button type="submit" disabled={pending}>
            {betting
              ? txState.status === "awaiting_signature" ? "Esperando firma…" : txState.status === "validating" ? "Verificando apuesta…" : "Confirmando apuesta…"
              : "Apostar"}
            <Icon name="arrow" size={18} />
          </Button>
        </form>
      )}
    </Card>
  );
}
