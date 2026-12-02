# Guía de Ejecución y Pruebas — Bethereum

Esta guía explica cómo levantar toda la infraestructura local de **Bethereum**, configurar **MetaMask**, ejecutar las pruebas automatizadas y probar manualmente cada flujo funcional (`CU-01` a `CU-10`) junto con el explorador **Otterscan**.

---

## 1. Requisitos previos

- **Docker Desktop** (o Docker Engine + Docker Compose v2) en ejecución.
- **Node.js 22+** y **npm** (solo necesarios para compilar y correr las pruebas locales fuera de Docker).
- Navegador web con la extensión **MetaMask** instalada.

---

## 2. Levantar el proyecto con Docker Compose

Desde la raíz del repositorio:

```bash
docker compose up -d --build
```

Este comando inicia los cuatro servicios definidos en `compose.yaml`:

| Servicio | Puerto / Acceso | Descripción |
| --- | --- | --- |
| `anvil-node` | `http://127.0.0.1:8545` | Nodo EVM local (Foundry Anvil, Chain ID `31337`). |
| `deployer` | Efímero (sale con código `0`) | Compila y despliega `SistemaApuestas.sol` con la Cuenta `#0` y guarda `/deployment/deployment.json`. |
| `frontend-dapp` | `http://127.0.0.1:3000` | Aplicación React servida con Nginx leyendo `deployment.json`. |
| `otterscan` | `http://127.0.0.1:5100` | Explorador de bloques local conectado al RPC de Anvil. |

### Verificar que todo arrancó correctamente

```bash
docker compose ps -a
docker compose logs deployer
```

- `bethereum-anvil-node-1` debe aparecer como `Up (healthy)`.
- `bethereum-deployer-1` debe aparecer como `Exited (0)` y mostrar en sus logs: `Contrato desplegado en 0x...`.
- `bethereum-frontend-dapp-1` y `bethereum-otterscan-1` deben estar `Up`.

---

## 3. Configurar MetaMask (Red local y cuentas de prueba)

### 3.1 Agregar la red Ethereum Local (Anvil)

En MetaMask, abre el selector de redes → **Agregar red manualmente** (o usa el botón **Cambiar a red 31337** en la barra superior de la dApp una vez conectada) con estos datos:

- **Nombre de la red:** `Ethereum Local (Anvil)`
- **Nueva URL de RPC:** `http://127.0.0.1:8545`
- **Identificador de cadena (Chain ID):** `31337`
- **Símbolo de la moneda:** `ETH`

### 3.2 Importar las cuentas deterministas de Anvil

> **Advertencia:** Estas claves privadas son exclusivamente de prueba local generadas por Anvil (`test test ... junk`). **Nunca** envíes fondos reales a estas direcciones.

En MetaMask → **Agregar cuenta o billetera hardware → Importar cuenta**:

| Rol en Bethereum | Cuenta | Dirección pública | Clave privada (solo desarrollo local) |
| --- | --- | --- | --- |
| **Árbitro** (`owner`) | Cuenta `#0` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| **Apostador 1** | Cuenta `#1` | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| **Apostador 2** | Cuenta `#2` | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |

---

## 4. Ejecutar pruebas automatizadas

Para instalar dependencias y ejecutar todas las pruebas unitarias y de compilación en local:

```bash
npm ci
npm run compile
npm test
npm run build:frontend
```

### Qué verifica cada comando

- **`npm run compile`**: compila `contracts/SistemaApuestas.sol` (y `contracts/test/ReceptorPrueba.sol`) con Solidity `0.8.28` y OpenZeppelin.
- **`npm test`**: ejecuta **19 pruebas Mocha en Hardhat**:
  - `test/SistemaApuestas.t.js` (**15 pruebas**): control de acceso `onlyOwner`, rechazo de eventos inexistentes (`RF-27`), acumulación de apuestas, expiración por tiempo (`evm_increaseTime`), reparto Parimutuel exacto y *dust*, reembolsos del 100 % en eventos cancelados o sin ganadores, bloqueo de doble cobro y de perdedores, recuperación ante fallo de transferencia (`RF-29`) y protección `ReentrancyGuard`.
  - `test/FrontendLib.t.js` (**4 pruebas**): carga de `deployment.json`, formateo y enlaces a Otterscan, decodificación de errores de MetaMask y *custom errors* del contrato (`RF-24`), y lectura de eventos/reclamos.
- **`npm run build:frontend`**: genera el bundle de producción de React con Vite en `frontend/dist/`.

---

## 5. Recorrido paso a paso para probar la dApp manualmente

Abre `http://127.0.0.1:3000` en el navegador y sigue esta secuencia para verificar todos los casos de uso (`CU-01` a `CU-10`):

### Paso 1: Conexión, roles y desconexión (`CU-01`)
1. Pulsa **Conectar MetaMask** y autoriza la **Cuenta `#0` (Árbitro)**.
2. Verifica en la barra superior: dirección `0xf39F...2266`, saldo en ETH (~`9999.997 ETH`), etiqueta **Árbitro** y la pestaña **Administración** visible en la barra lateral.
3. Cambia en MetaMask a la **Cuenta `#1` (Apostador 1)**: comprueba que la etiqueta cambia a **Apostador** y **Administración** desaparece.
4. Pulsa **Desconectar** y verifica que la aplicación vuelve al estado desconectado. Reconecta con la **Cuenta `#0`**.

### Paso 2: Validación de red y rechazo de firma (`CU-02`)
1. Cambia temporalmente la red en MetaMask (por ejemplo a *Ethereum Mainnet*): la barra superior mostrará **Red incorrecta** y las operaciones quedarán bloqueadas. Pulsa **Cambiar a red 31337** para volver a Anvil.
2. En **Administración**, llena un evento y al abrirse MetaMask pulsa **Rechazar**: la interfaz mostrará el motivo claro (*"Operación rechazada en MetaMask por el usuario."*).

### Paso 3: Crear evento deportivo (`CU-03`)
1. Con la **Cuenta `#0` (Árbitro)** en **Administración**, crea un evento:
   - **Descripción:** `Real Madrid vs Barcelona`
   - **Opción A:** `Real Madrid`
   - **Opción B:** `Barcelona`
   - **Fecha límite:** selecciona una fecha/hora futura (por defecto viene configurada a +1 hora).
2. Confirma en MetaMask. Verás el aviso **Transacción confirmada** con el enlace **Ver en Otterscan**.

### Paso 4: Consultar pozos y apostar en modelo Parimutuel (`CU-04`, `CU-05`)
1. Ve a **Eventos** y abre **Ver detalle** del evento `#1`.
2. Cambia a la **Cuenta `#1` (Apostador 1)**:
   - Selecciona **Real Madrid (Opción A)** y apuesta `1` ETH.
   - Vuelve a apostar `0.5` ETH a **Real Madrid**. Verifica que **Tu apuesta** acumula `1.5 ETH` y el pozo de Opción A es `1.5 ETH`.
3. Cambia a la **Cuenta `#2` (Apostador 2)**:
   - Selecciona **Barcelona (Opción B)** y apuesta `3` ETH.
   - Verifica que el **Pozo total acumulado** es `4.5 ETH`.

### Paso 5: Cerrar apuestas y resolver resultado (`CU-06`, `CU-07`)
1. Cambia a la **Cuenta `#0` (Árbitro)** y entra al detalle del evento `#1`.
2. Pulsa **Cerrar apuestas** y confirma en MetaMask. El estado pasará a `CERRADO` (si pruebas con la Cuenta `#1`, el botón **Apostar** aparecerá deshabilitado).
3. Selecciona **Opción A: Real Madrid** en **Resolver resultado** y pulsa **Resolver evento**. El estado pasará a `RESUELTO`.

### Paso 6: Reclamar premio y comprobar bloqueos (`CU-09`)
1. Cambia a la **Cuenta `#1` (ganador)**:
   - En **Estado de cobro y premios** verás disponible un **premio Parimutuel de `4.5 ETH`**.
   - Pulsa **Reclamar 4.5 ETH** y confirma. El saldo subirá ~`4.5 ETH`, el estado pasará a **Ya cobrado** y no podrá volver a reclamar.
2. Cambia a la **Cuenta `#2` (perdedor)**:
   - Verás **Sin cobro disponible** indicando que apostaste únicamente a la opción perdedora.

### Paso 7: Cancelación y reembolso del 100 % (`CU-08`, `CU-09`)
1. Con la **Cuenta `#0`**, crea un segundo evento (`Partido Cancelado`) y apuesta `2` ETH con la **Cuenta `#1`**.
2. Con la **Cuenta `#0`**, pulsa **Cancelar evento**. El estado pasará a `CANCELADO`.
3. Con la **Cuenta `#1`**, pulsa **Reclamar 2 ETH** para recuperar el **reembolso del 100 %**.

### Paso 8: Auditar en Otterscan (`CU-10`)
1. Haz clic en **Ver en Otterscan** desde cualquier banner de confirmación o en la lista **Transacciones recientes** de la barra lateral (o en **Ver contrato en Otterscan**).
2. En `http://127.0.0.1:5100` verifica:
   - **Status:** `Success`
   - **Interacted With (To):** dirección del contrato `SistemaApuestas`
   - **Transfer / Value:** transferencia de ETH del pozo o apuesta
   - Pestaña **Logs**: eventos emitidos (`EventoCreado`, `ApuestaRegistrada`, `ApuestasCerradas`, `EventoResuelto`, `EventoCancelado`, `PremioReclamado`).

---

## 6. Persistencia, reinicio limpio y solución de problemas

### Persistencia en el repositorio (`data/`)
`compose.yaml` monta dos carpetas locales del repositorio para que el estado se conserve al hacer `docker compose down` / `docker compose up` o al compartirlo por Git:
- `data/anvil/anvil-state.json`: estado de la blockchain local (bloques, eventos, apuestas, saldos y *nonces*), guardado cada 5 segundos y al detener `anvil-node`.
- `data/deployment/deployment.json`: dirección del contrato desplegado y su ABI.

### Reiniciar la blockchain desde cero (opcional)
```bash
docker compose down
rm -f data/anvil/anvil-state.json data/deployment/deployment.json
docker compose up -d --build
```

### Error de *nonce* en MetaMask tras un reinicio limpio
Si borras `data/anvil/anvil-state.json` y reinicias desde el bloque `0`, el *nonce* on-chain de tus cuentas vuelve a `0` mientras MetaMask conserva en caché el *nonce* anterior. Para solucionarlo:
1. Abre MetaMask → asegúrate de tener seleccionada tu red local → `⋮` → **Configuración → Avanzado → Borrar datos de pestaña de actividad** (o elimina y vuelve a agregar la red `Ethereum Local` en **Configuración → Redes**).
2. Recarga `http://127.0.0.1:3000`.
