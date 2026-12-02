# Requerimientos funcionales de Bethereum

Bethereum es un prototipo de apuestas deportivas con dos opciones y un pozo común por evento. Opera en la red local de Ethereum (Anvil, Chain ID `31337`) con ETH de prueba. El árbitro administra los eventos y los apostadores usan su cuenta de MetaMask para apostar y solicitar cobros.

## Contextos y agregado

| Contexto | Responsabilidad | Casos de uso |
| --- | --- | --- |
| [Acceso con billetera](#acceso-con-billetera) | Identificar al usuario por la dirección pública de su cuenta de MetaMask y solicitar su firma. | CU-01, CU-02 |
| [Apuestas deportivas](#apuestas-deportivas) | Gestionar los eventos, las apuestas, los pozos y los cobros. | CU-03 a CU-09 |
| [Trazabilidad en Ethereum](#trazabilidad-en-ethereum) | Verificar las transacciones confirmadas y sus registros en Otterscan. | CU-10 |

El agregado **`EventoDeportivo`** pertenece al contexto de apuestas deportivas. Cada evento agrupa su estado, las dos opciones, los pozos, los importes acumulados por billetera y el estado de cada cobro. El contrato aplica las reglas de cierre, reparto y cobro por evento.

## Seguimiento

Cada casilla representa un requisito identificado por su código `RF`. Al verificarlo, marca la casilla y agrega junto al código el enlace a la prueba, al cambio o a la evidencia de la demostración. Usa el código `CU` para relacionar cambios que cubran un caso de uso completo.

## Acceso con billetera

El usuario conecta una cuenta existente de MetaMask. Bethereum utiliza su dirección pública como identificador.

### CU-01 Conectar y gestionar la cuenta

La cuenta activa determina qué rol se muestra y a qué dirección se atribuyen las operaciones.

- [ ] **RF-01** Conectar a Bethereum la cuenta que el usuario autorice desde MetaMask.
- [ ] **RF-02** Identificar el rol de la dirección activa al conectar MetaMask o cambiar de cuenta.
- [ ] **RF-35** Mostrar la dirección pública de la cuenta conectada.
- [ ] **RF-36** Mostrar el saldo en ETH de la cuenta conectada en la red local.
- [ ] **RF-37** Desconectar la cuenta de Bethereum cuando el usuario lo solicite.

### CU-02 Autorizar una operación

El árbitro y el apostador usan su cuenta activa para firmar las transacciones que envían al contrato.

- [ ] **RF-25** Verificar que MetaMask esté en la red local de Ethereum antes de solicitar una firma.
- [ ] **RF-03** Solicitar en MetaMask la firma de cada operación que modifique el estado del contrato.
- [ ] **RF-24** Mostrar en la aplicación el motivo de rechazo de una operación.

## Apuestas deportivas

- [ ] **RF-27** Rechazar en el contrato las operaciones que indiquen un identificador de evento inexistente. Aplica a todos los casos que reciban un identificador de evento.

### CU-03 Crear un evento

El árbitro publica el encuentro y establece el plazo para apostar.

- [ ] **RF-07** Crear en el contrato un evento en estado `ABIERTO`, exclusivamente desde la cuenta del árbitro, con una descripción, dos opciones con nombre y una fecha límite futura.

### CU-04 Consultar un evento

El usuario revisa las opciones y el pozo antes de apostar o consulta el resultado cuando el evento se resuelve.

- [ ] **RF-04** Listar los eventos deportivos registrados en el contrato.
- [ ] **RF-05** Mostrar el detalle de un evento con su descripción, sus dos opciones, la fecha límite, el estado y la opción ganadora cuando esté definida.
- [ ] **RF-06** Mostrar el pozo total y el acumulado de cada opción con los importes actualizados tras cada apuesta confirmada.
- [ ] **RF-26** Mostrar el importe que la billetera conectada ha apostado en cada opción del evento.

### CU-05 Apostar a una opción

El apostador aporta ETH al pozo común. Cada nuevo aporte cuenta para la opción elegida.

- [ ] **RF-11** Registrar una apuesta en el contrato solo si el evento está abierto, el plazo sigue vigente, la opción es válida y el monto en ETH es mayor que cero.
- [ ] **RF-12** Custodiar en el contrato el ETH de cada apuesta aceptada.
- [ ] **RF-13** Acumular el importe apostado por cada billetera, evento y opción.
- [ ] **RF-14** Incrementar el pozo de la opción elegida con el importe de cada apuesta aceptada.
- [ ] **RF-15** Calcular el pozo total del evento como la suma de los pozos de sus dos opciones.

### CU-06 Cerrar las apuestas

El árbitro puede detener la recepción de apuestas antes de la fecha límite para continuar con la resolución.

- [ ] **RF-08** Cambiar en el contrato un evento de `ABIERTO` a `CERRADO`, exclusivamente desde la cuenta del árbitro.

### CU-07 Resolver un evento

El árbitro registra el resultado deportivo que determina el reparto del pozo.

- [ ] **RF-09** Resolver en el contrato un evento cerrado o un evento abierto con el plazo vencido, fijando una de sus dos opciones como ganadora definitiva, exclusivamente desde la cuenta del árbitro.

### CU-08 Cancelar un evento

El árbitro invalida el evento para que los apostadores puedan recuperar sus aportes. La regla de cancelación corresponde a la sección 7.2 del anteproyecto.

- [ ] **RF-10** Cambiar en el contrato un evento abierto o cerrado a `CANCELADO`, exclusivamente desde la cuenta del árbitro.

### CU-09 Reclamar un premio o reembolso

Tras la resolución o cancelación, cada apostador solicita desde su cuenta el importe que le corresponde.

- [ ] **RF-28** Mostrar si la billetera conectada tiene un cobro disponible, ya cobró o no tiene importe por cobrar para el evento.
- [ ] **RF-16** Permitir que una billetera que apostó solicite el cobro de un evento resuelto o cancelado.
- [ ] **RF-17** Calcular el premio multiplicando el importe apostado por la billetera a la opción ganadora por el pozo total y dividiendo el resultado entre el pozo de la opción ganadora, con división entera en wei.
- [ ] **RF-18** Calcular el reembolso como el 100 % de lo apostado por la billetera en ambas opciones cuando el evento se cancele o la opción declarada ganadora no tenga apuestas.
- [ ] **RF-19** Rechazar el cobro de una billetera que solo apostó a la opción perdedora cuando haya apuestas ganadoras.
- [ ] **RF-20** Impedir que una billetera cobre más de una vez por el mismo evento.
- [ ] **RF-21** Transferir el premio o reembolso en ETH a la billetera que solicita un cobro válido.
- [ ] **RF-29** Revertir el cobro si falla la transferencia de ETH para que la billetera pueda volver a solicitarlo.

## Trazabilidad en Ethereum

### CU-10 Verificar una transacción

El usuario abre el explorador local para comprobar qué operación quedó registrada en Ethereum.

- [ ] **RF-22** Emitir un registro en Ethereum por cada creación de evento, apuesta, cierre, resolución, cancelación o cobro confirmado.
- [ ] **RF-23** Mostrar el hash de cada transacción confirmada como enlace a Otterscan.
- [ ] **RF-30** Consultar en Otterscan la dirección del contrato, el valor de la transacción y los registros emitidos.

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

**Fuente base** · *Sistema de Apuestas Descentralizado sobre Ethereum*, anteproyecto v2.0, secciones 5 a 7.
