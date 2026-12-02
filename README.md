# Bethereum
dApp de apuestas con pozo común (Parimutuel) sobre Ethereum. Solidity + OpenZeppelin, Hardhat, Anvil, Otterscan, React y Docker Compose.

## Arranque local

```bash
docker compose up -d --build
```

- [Aplicación](http://127.0.0.1:3000)
- [Otterscan](http://127.0.0.1:5100)
- RPC de Anvil en `http://127.0.0.1:8545` con Chain ID `31337`

El desplegador publica la dirección y la ABI del contrato en `data/deployment/deployment.json` y `anvil-node` persiste el estado de la cadena en `data/anvil/anvil-state.json`. Si detienes y vuelves a levantar con `docker compose down` y `docker compose up -d`, el proyecto retoma exactamente donde se quedó. Para reiniciar desde cero en una cadena limpia, ejecuta `docker compose down`, elimina `data/anvil/anvil-state.json` y `data/deployment/deployment.json`, y vuelve a levantar el conjunto.

## Documentación

- [Requerimientos funcionales](REQUERIMIENTOS.md)
- [Reglas de diseño y arquitectura del frontend](frontend/AGENTS.md)
