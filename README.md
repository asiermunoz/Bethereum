# Bethereum
dApp de apuestas con pozo común (Parimutuel) sobre Ethereum. Solidity + OpenZeppelin, Hardhat, Anvil, Otterscan, React y Docker Compose.

## Arranque local

```bash
docker compose up -d --build
```

- [Aplicación](http://127.0.0.1:3000)
- [Otterscan](http://127.0.0.1:5100)
- RPC de Anvil en `http://127.0.0.1:8545` con Chain ID `31337`

El desplegador termina después de publicar la dirección y la ABI del contrato base. Para reiniciar la demo desde una cadena limpia, ejecuta `docker compose down` y vuelve a levantar el conjunto.

## Documentación

- [Requerimientos funcionales](REQUERIMIENTOS.md)
- [Reglas de diseño y arquitectura del frontend](frontend/AGENTS.md)
