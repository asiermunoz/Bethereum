# Requerimientos funcionales de Bethereum

Bethereum es un prototipo de apuestas deportivas con dos opciones y un pozo común por evento. Opera en la red local de Ethereum (Anvil, Chain ID `31337`) con ETH de prueba. El árbitro administra los eventos y los apostadores usan su cuenta de MetaMask para apostar y solicitar cobros.

## Contextos y agregado

| Contexto | Responsabilidad | Casos de uso |
| --- | --- | --- |
| [Acceso con billetera](#acceso-con-billetera) | Identificar al usuario por la dirección pública de su cuenta de MetaMask y solicitar su firma. | CU-01, CU-02 |
| [Apuestas deportivas](#apuestas-deportivas) | Gestionar los eventos, las apuestas, los pozos y los cobros. | CU-03 a CU-09 |
| [Trazabilidad en Ethereum](#trazabilidad-en-ethereum) | Consultar las apuestas y los cobros de una billetera y verificar sus transacciones en Otterscan. | CU-10, CU-11 |

El agregado **`EventoDeportivo`** pertenece al contexto de apuestas deportivas. Cada evento agrupa su estado, las dos opciones, los pozos, los importes acumulados por billetera y el estado de cada cobro. El contrato aplica las reglas de cierre, reparto y cobro por evento.

## Seguimiento

Cada casilla representa un requisito identificado por su código `RF`. Al verificarlo, marca la casilla y agrega junto al código el enlace a la prueba, al cambio o a la evidencia de la demostración. Usa el código `CU` para relacionar cambios que cubran un caso de uso completo.

## Acceso con billetera

El usuario conecta una cuenta existente de MetaMask. Bethereum utiliza su dirección pública como identificador.

### CU-01 Conectar y gestionar la cuenta

La cuenta activa determina qué rol se muestra y a qué dirección se atribuyen las operaciones.

- [x] **RF-01** ([`useWallet.js`](frontend/src/features/wallet/useWallet.js), E2E Chrome) Conectar a Bethereum la cuenta que el usuario autorice desde MetaMask.
- [x] **RF-02** ([`useWallet.js`](frontend/src/features/wallet/useWallet.js), [`WalletBar.jsx`](frontend/src/features/wallet/WalletBar.jsx)) Identificar el rol de la dirección activa al conectar MetaMask o cambiar de cuenta.
- [x] **RF-35** ([`WalletBar.jsx`](frontend/src/features/wallet/WalletBar.jsx), E2E Chrome) Mostrar la dirección pública de la cuenta conectada.
- [x] **RF-36** ([`useWallet.js`](frontend/src/features/wallet/useWallet.js), [`WalletBar.jsx`](frontend/src/features/wallet/WalletBar.jsx)) Mostrar el saldo en ETH de la cuenta conectada en la red local.
- [x] **RF-37** ([`useWallet.js`](frontend/src/features/wallet/useWallet.js), [`WalletBar.jsx`](frontend/src/features/wallet/WalletBar.jsx)) Desconectar la cuenta de Bethereum cuando el usuario lo solicite.

### CU-02 Autorizar una operación

El árbitro y el apostador usan su cuenta activa para firmar las transacciones que envían al contrato.

- [x] **RF-25** ([`useEvents.js`](frontend/src/features/events/useEvents.js), [`WalletBar.jsx`](frontend/src/features/wallet/WalletBar.jsx)) Verificar que MetaMask esté en la red local de Ethereum antes de solicitar una firma.
- [x] **RF-03** ([`useEvents.js`](frontend/src/features/events/useEvents.js), [`contract.js`](frontend/src/lib/ethereum/contract.js)) Solicitar en MetaMask la firma de cada operación que modifique el estado del contrato.
- [x] **RF-24** ([`errors.js`](frontend/src/lib/ethereum/errors.js), [`FrontendLib.t.js`](test/FrontendLib.t.js)) Mostrar en la aplicación el motivo de rechazo de una operación.

## Apuestas deportivas

- [x] **RF-27** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Rechazar en el contrato las operaciones que indiquen un identificador de evento inexistente. Aplica a todos los casos que reciban un identificador de evento.

### CU-03 Crear un evento

El árbitro publica el encuentro y establece el plazo para apostar.

- [x] **RF-07** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js), [`AdminPanel.jsx`](frontend/src/features/events/AdminPanel.jsx)) Crear en el contrato un evento en estado `ABIERTO`, exclusivamente desde la cuenta del árbitro, con una descripción, dos opciones con nombre y una fecha límite futura.

### CU-04 Consultar un evento

El usuario revisa las opciones y el pozo antes de apostar o consulta el resultado cuando el evento se resuelve.

- [x] **RF-04** ([`contract.js`](frontend/src/lib/ethereum/contract.js), [`EventList.jsx`](frontend/src/features/events/EventList.jsx), [`FrontendLib.t.js`](test/FrontendLib.t.js)) Listar los eventos deportivos registrados en el contrato.
- [x] **RF-05** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`EventDetail.jsx`](frontend/src/features/events/EventDetail.jsx)) Mostrar el detalle de un evento con su descripción, sus dos opciones, la fecha límite, el estado y la opción ganadora cuando esté definida.
- [x] **RF-06** ([`useEvents.js`](frontend/src/features/events/useEvents.js), [`EventDetail.jsx`](frontend/src/features/events/EventDetail.jsx)) Mostrar el pozo total y el acumulado de cada opción con los importes actualizados tras cada apuesta confirmada.
- [x] **RF-26** ([`contract.js`](frontend/src/lib/ethereum/contract.js), [`EventDetail.jsx`](frontend/src/features/events/EventDetail.jsx), [`FrontendLib.t.js`](test/FrontendLib.t.js)) Mostrar el importe que la billetera conectada ha apostado en cada opción del evento.
- [x] **RF-40** ([`EventMarketLive.jsx`](frontend/src/features/events/EventMarketLive.jsx), [`FrontendLib.t.js`](test/FrontendLib.t.js)) Actualizar la lista de apuestas confirmadas del encuentro con su opción, importe, billetera, fecha y enlace a la transacción.
- [x] **RF-41** ([`EventMarketLive.jsx`](frontend/src/features/events/EventMarketLive.jsx)) Graficar el ETH acumulado por opción en cada apuesta confirmada del encuentro.

### CU-05 Apostar a una opción

El apostador aporta ETH al pozo común. Cada nuevo aporte cuenta para la opción elegida.

- [x] **RF-11** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Registrar una apuesta en el contrato solo si el evento está abierto, el plazo sigue vigente, la opción es válida y el monto en ETH es mayor que cero.
- [x] **RF-12** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Custodiar en el contrato el ETH de cada apuesta aceptada.
- [x] **RF-13** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Acumular el importe apostado por cada billetera, evento y opción.
- [x] **RF-14** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Incrementar el pozo de la opción elegida con el importe de cada apuesta aceptada.
- [x] **RF-15** ([`contract.js`](frontend/src/lib/ethereum/contract.js), [`SistemaApuestas.sol`](contracts/SistemaApuestas.sol)) Calcular el pozo total del evento como la suma de los pozos de sus dos opciones.

### CU-06 Cerrar las apuestas

El árbitro puede detener la recepción de apuestas antes de la fecha límite para continuar con la resolución.

- [x] **RF-08** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js), [`EventDetail.jsx`](frontend/src/features/events/EventDetail.jsx)) Cambiar en el contrato un evento de `ABIERTO` a `CERRADO`, exclusivamente desde la cuenta del árbitro.

### CU-07 Resolver un evento

El árbitro registra el resultado deportivo que determina el reparto del pozo.

- [x] **RF-09** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js), [`EventDetail.jsx`](frontend/src/features/events/EventDetail.jsx)) Resolver en el contrato un evento cerrado o un evento abierto con el plazo vencido, fijando una de sus dos opciones como ganadora definitiva, exclusivamente desde la cuenta del árbitro.

### CU-08 Cancelar un evento

El árbitro invalida el evento para que los apostadores puedan recuperar sus aportes. La regla de cancelación corresponde a la sección 7.2 del anteproyecto.

- [x] **RF-10** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js), [`EventDetail.jsx`](frontend/src/features/events/EventDetail.jsx)) Cambiar en el contrato un evento abierto o cerrado a `CANCELADO`, exclusivamente desde la cuenta del árbitro.

### CU-09 Reclamar un premio o reembolso

Tras la resolución o cancelación, cada apostador solicita desde su cuenta el importe que le corresponde.

- [x] **RF-28** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`EventDetail.jsx`](frontend/src/features/events/EventDetail.jsx), [`FrontendLib.t.js`](test/FrontendLib.t.js)) Mostrar si la billetera conectada tiene un cobro disponible, ya cobró o no tiene importe por cobrar para el evento.
- [x] **RF-16** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Permitir que una billetera que apostó solicite el cobro de un evento resuelto o cancelado.
- [x] **RF-17** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Calcular el premio multiplicando el importe apostado por la billetera a la opción ganadora por el pozo total y dividiendo el resultado entre el pozo de la opción ganadora, con división entera en wei.
- [x] **RF-18** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Calcular el reembolso como el 100 % de lo apostado por la billetera en ambas opciones cuando el evento se cancele o la opción declarada ganadora no tenga apuestas.
- [x] **RF-19** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Rechazar el cobro de una billetera que solo apostó a la opción perdedora cuando haya apuestas ganadoras.
- [x] **RF-20** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Impedir que una billetera cobre más de una vez por el mismo evento.
- [x] **RF-21** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Transferir el premio o reembolso en ETH a la billetera que solicita un cobro válido.
- [x] **RF-29** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`ReceptorPrueba.sol`](contracts/test/ReceptorPrueba.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Revertir el cobro si falla la transferencia de ETH para que la billetera pueda volver a solicitarlo.

## Trazabilidad en Ethereum

### CU-10 Verificar una transacción

El usuario abre el explorador local para comprobar qué operación quedó registrada en Ethereum.

- [x] **RF-22** ([`SistemaApuestas.sol`](contracts/SistemaApuestas.sol), [`SistemaApuestas.t.js`](test/SistemaApuestas.t.js)) Emitir un registro en Ethereum por cada creación de evento, apuesta, cierre, resolución, cancelación o cobro confirmado.
- [x] **RF-23** ([`otterscan.js`](frontend/src/lib/ethereum/otterscan.js), [`TxStatusBanner.jsx`](frontend/src/features/events/TxStatusBanner.jsx), [`App.jsx`](frontend/src/app/App.jsx)) Mostrar el hash de cada transacción confirmada como enlace a Otterscan.
- [x] **RF-30** ([`compose.yaml`](compose.yaml), E2E Otterscan en `http://127.0.0.1:5100`) Consultar en Otterscan la dirección del contrato, el valor de la transacción y los registros emitidos.

### CU-11 Consultar el historial de la billetera

El usuario revisa la actividad confirmada de la cuenta activa en Ethereum local.

- [x] **RF-38** ([`BetHistory.jsx`](frontend/src/features/history/BetHistory.jsx), [`FrontendLib.t.js`](test/FrontendLib.t.js)) Listar las apuestas confirmadas de la billetera activa con su encuentro, opción, importe y fecha.
- [x] **RF-39** ([`BetHistory.jsx`](frontend/src/features/history/BetHistory.jsx), [`FrontendLib.t.js`](test/FrontendLib.t.js)) Listar los premios y reembolsos cobrados por la billetera activa.

## Escenarios de verificación

| Escenario | Requisitos de referencia |
| --- | --- |
| Conectar una cuenta, comprobar su dirección y saldo, cambiar a otra con distinto rol y desconectarse. | RF-01, RF-02, RF-35 a RF-37 |
| Comprobar el bloqueo de la firma en otra red y el mensaje al rechazar una firma en MetaMask desde la red local. | RF-03, RF-24, RF-25 |
| Crear un evento, comprobar su listado y detalle, y apostar varias veces desde una cuenta para verificar los acumulados. | RF-04 a RF-07, RF-11 a RF-15, RF-26 |
| Cerrar un evento manualmente, rechazar una nueva apuesta y registrar el resultado. | RF-08, RF-09, RF-11 |
| Dejar vencer un evento abierto, rechazar una apuesta tardía y registrar el resultado. | RF-09, RF-11 |
| Intentar operar sobre un evento inexistente y comprobar el rechazo del contrato. | RF-27 |
| Consultar el estado del cobro, cobrar un premio proporcional y comprobar los rechazos por pérdida y segundo cobro. | RF-16, RF-17, RF-19 a RF-21, RF-28 |
| Reclamar el reembolso de un evento cancelado o de uno resuelto cuya opción ganadora no recibió apuestas. | RF-10, RF-16, RF-18, RF-21 |
| Simular una transferencia fallida y comprobar que el cobro se puede volver a solicitar. | RF-29 |
| Abrir en Otterscan el enlace de una transacción confirmada y verificar sus datos. | RF-22, RF-23, RF-30 |
| Abrir Mis apuestas, consultar las pestañas de apuestas y cobros, y cambiar de cuenta para comprobar su historial. | RF-38, RF-39 |
| Abrir el detalle de un encuentro, confirmar una apuesta y comprobar que aparece en la lista y en el gráfico sin recargar. | RF-40, RF-41 |

**Fuente base** · *Sistema de Apuestas Descentralizado sobre Ethereum*, anteproyecto v2.0, secciones 5 a 7.
