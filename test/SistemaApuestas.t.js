import { expect } from "chai";
import { network } from "hardhat";

describe("SistemaApuestas", function () {
  async function desplegarContrato() {
    const { ethers, networkHelpers } = await network.create();
    const [arbitro, apostador1, apostador2, apostador3, externo] = await ethers.getSigners();
    const sistema = await ethers.deployContract("SistemaApuestas");
    return { sistema, arbitro, apostador1, apostador2, apostador3, externo, ethers, networkHelpers };
  }

  async function crearEventoFuturo(sistema, ethers, networkHelpers, offsetSegundos = 3600) {
    const ultimoBloque = await ethers.provider.getBlock("latest");
    const fechaLimite = BigInt(ultimoBloque.timestamp + offsetSegundos);
    await sistema.crearEvento("Real Madrid vs Barcelona", "Real Madrid", "Barcelona", fechaLimite);
    return fechaLimite;
  }

  describe("Creación de eventos y control de acceso (RF-07, RF-22, RF-27)", function () {
    it("permite al árbitro crear un evento válido en estado ABIERTO y emite EventoCreado", async function () {
      const { sistema, ethers, networkHelpers } = await desplegarContrato();
      const ultimoBloque = await ethers.provider.getBlock("latest");
      const fechaLimite = BigInt(ultimoBloque.timestamp + 3600);

      await expect(sistema.crearEvento("Final UCL", "Equipo A", "Equipo B", fechaLimite))
        .to.emit(sistema, "EventoCreado")
        .withArgs(1n, "Final UCL", "Equipo A", "Equipo B", fechaLimite);

      expect(await sistema.totalEventos()).to.equal(1n);

      const evento = await sistema.obtenerEvento(1n);
      expect(evento.id).to.equal(1n);
      expect(evento.descripcion).to.equal("Final UCL");
      expect(evento.opcionA).to.equal("Equipo A");
      expect(evento.opcionB).to.equal("Equipo B");
      expect(evento.fechaLimite).to.equal(fechaLimite);
      expect(evento.pozoOpcionA).to.equal(0n);
      expect(evento.pozoOpcionB).to.equal(0n);
      expect(evento.opcionGanadora).to.equal(0);
      expect(evento.estado).to.equal(0); // ABIERTO
    });

    it("rechaza la creación, cierre, resolución y cancelación desde cuentas distintas al árbitro (onlyOwner)", async function () {
      const { sistema, apostador1, ethers, networkHelpers } = await desplegarContrato();
      const fechaLimite = await crearEventoFuturo(sistema, ethers, networkHelpers);

      await expect(
        sistema.connect(apostador1).crearEvento("Otro", "A", "B", fechaLimite + 100n),
      ).to.be.revertedWithCustomError(sistema, "OwnableUnauthorizedAccount");

      await expect(
        sistema.connect(apostador1).cerrarApuestas(1n),
      ).to.be.revertedWithCustomError(sistema, "OwnableUnauthorizedAccount");

      await expect(
        sistema.connect(apostador1).resolverEvento(1n, 1),
      ).to.be.revertedWithCustomError(sistema, "OwnableUnauthorizedAccount");

      await expect(
        sistema.connect(apostador1).cancelarEvento(1n),
      ).to.be.revertedWithCustomError(sistema, "OwnableUnauthorizedAccount");
    });

    it("rechaza crear eventos con datos vacíos o fecha límite no futura", async function () {
      const { sistema, ethers } = await desplegarContrato();
      const ultimoBloque = await ethers.provider.getBlock("latest");
      const ahora = BigInt(ultimoBloque.timestamp);

      await expect(
        sistema.crearEvento("", "A", "B", ahora + 3600n),
      ).to.be.revertedWithCustomError(sistema, "DescripcionVacia");

      await expect(
        sistema.crearEvento("Partido", "", "B", ahora + 3600n),
      ).to.be.revertedWithCustomError(sistema, "OpcionesInvalidas");

      await expect(
        sistema.crearEvento("Partido", "A", "", ahora + 3600n),
      ).to.be.revertedWithCustomError(sistema, "OpcionesInvalidas");

      await expect(
        sistema.crearEvento("Partido", "A", "B", ahora),
      ).to.be.revertedWithCustomError(sistema, "FechaLimiteInvalida");
    });

    it("rechaza operaciones con identificador de evento inexistente (RF-27)", async function () {
      const { sistema, apostador1 } = await desplegarContrato();

      for (const idInvalido of [0n, 99n]) {
        await expect(sistema.obtenerEvento(idInvalido))
          .to.be.revertedWithCustomError(sistema, "EventoInexistente")
          .withArgs(idInvalido);

        await expect(sistema.calcularReclamo(idInvalido, apostador1.address))
          .to.be.revertedWithCustomError(sistema, "EventoInexistente")
          .withArgs(idInvalido);

        await expect(sistema.connect(apostador1).apostar(idInvalido, 1, { value: 1000n }))
          .to.be.revertedWithCustomError(sistema, "EventoInexistente")
          .withArgs(idInvalido);

        await expect(sistema.cerrarApuestas(idInvalido))
          .to.be.revertedWithCustomError(sistema, "EventoInexistente")
          .withArgs(idInvalido);

        await expect(sistema.resolverEvento(idInvalido, 1))
          .to.be.revertedWithCustomError(sistema, "EventoInexistente")
          .withArgs(idInvalido);

        await expect(sistema.cancelarEvento(idInvalido))
          .to.be.revertedWithCustomError(sistema, "EventoInexistente")
          .withArgs(idInvalido);

        await expect(sistema.connect(apostador1).reclamarPremio(idInvalido))
          .to.be.revertedWithCustomError(sistema, "EventoInexistente")
          .withArgs(idInvalido);
      }
    });
  });

  describe("Registro de apuestas y validaciones (RF-11 a RF-15, RF-26)", function () {
    it("custodia ETH, acumula múltiples apuestas por usuario y opción y actualiza pozos", async function () {
      const { sistema, apostador1, apostador2, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      const monto1 = ethers.parseEther("1.0");
      const monto2 = ethers.parseEther("0.5");
      const monto3 = ethers.parseEther("2.0");

      await expect(sistema.connect(apostador1).apostar(1n, 1, { value: monto1 }))
        .to.emit(sistema, "ApuestaRegistrada")
        .withArgs(1n, apostador1.address, 1, monto1);

      await sistema.connect(apostador1).apostar(1n, 1, { value: monto2 });
      await sistema.connect(apostador1).apostar(1n, 2, { value: monto3 });
      await sistema.connect(apostador2).apostar(1n, 2, { value: monto1 });

      const evento = await sistema.obtenerEvento(1n);
      expect(evento.pozoOpcionA).to.equal(monto1 + monto2);
      expect(evento.pozoOpcionB).to.equal(monto3 + monto1);

      expect(await sistema.apuestas(1n, apostador1.address, 1)).to.equal(monto1 + monto2);
      expect(await sistema.apuestas(1n, apostador1.address, 2)).to.equal(monto3);
      expect(await sistema.apuestas(1n, apostador2.address, 2)).to.equal(monto1);

      const saldoContrato = await ethers.provider.getBalance(await sistema.getAddress());
      expect(saldoContrato).to.equal(monto1 + monto2 + monto3 + monto1);
    });

    it("rechaza apuestas con monto 0, opción inválida, evento cerrado o plazo vencido", async function () {
      const { sistema, apostador1, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers, 600);

      await expect(
        sistema.connect(apostador1).apostar(1n, 1, { value: 0n }),
      ).to.be.revertedWithCustomError(sistema, "MontoCero");

      await expect(
        sistema.connect(apostador1).apostar(1n, 0, { value: ethers.parseEther("1") }),
      ).to.be.revertedWithCustomError(sistema, "OpcionInvalida");

      await expect(
        sistema.connect(apostador1).apostar(1n, 3, { value: ethers.parseEther("1") }),
      ).to.be.revertedWithCustomError(sistema, "OpcionInvalida");

      // Evento 1: cierre manual
      await expect(sistema.cerrarApuestas(1n))
        .to.emit(sistema, "ApuestasCerradas")
        .withArgs(1n);

      await expect(
        sistema.connect(apostador1).apostar(1n, 1, { value: ethers.parseEther("1") }),
      ).to.be.revertedWithCustomError(sistema, "EstadoInvalido");

      // Evento 2: vencimiento por tiempo (evm_increaseTime)
      await crearEventoFuturo(sistema, ethers, networkHelpers, 300);
      await ethers.provider.send("evm_increaseTime", [301]);
      await ethers.provider.send("evm_mine", []);

      await expect(
        sistema.connect(apostador1).apostar(2n, 1, { value: ethers.parseEther("1") }),
      ).to.be.revertedWithCustomError(sistema, "PlazoVencido");
    });
  });

  describe("Cierre, resolución, cancelación y reparto Parimutuel (RF-08 a RF-10, RF-16 a RF-21, RF-28)", function () {
    it("impide resolver antes del cierre o vencimiento y valida la opción ganadora", async function () {
      const { sistema, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers, 3600);

      await expect(sistema.resolverEvento(1n, 1))
        .to.be.revertedWithCustomError(sistema, "NoEsResolvible");

      await sistema.cerrarApuestas(1n);

      await expect(sistema.resolverEvento(1n, 0))
        .to.be.revertedWithCustomError(sistema, "OpcionInvalida");

      await expect(sistema.resolverEvento(1n, 1))
        .to.emit(sistema, "EventoResuelto")
        .withArgs(1n, 1);

      await expect(sistema.cerrarApuestas(1n))
        .to.be.revertedWithCustomError(sistema, "EstadoInvalido");

      await expect(sistema.cancelarEvento(1n))
        .to.be.revertedWithCustomError(sistema, "EstadoInvalido");

      await expect(sistema.resolverEvento(1n, 2))
        .to.be.revertedWithCustomError(sistema, "EstadoInvalido");
    });

    it("permite resolver un evento abierto una vez vencida la fecha límite", async function () {
      const { sistema, apostador1, apostador2, ethers, networkHelpers } = await desplegarContrato();
      const fechaLimite = await crearEventoFuturo(sistema, ethers, networkHelpers, 120);

      await sistema.connect(apostador1).apostar(1n, 1, { value: ethers.parseEther("1") });
      await sistema.connect(apostador2).apostar(1n, 2, { value: ethers.parseEther("1") });

      await networkHelpers.time.increaseTo(fechaLimite);

      await expect(sistema.resolverEvento(1n, 2))
        .to.emit(sistema, "EventoResuelto")
        .withArgs(1n, 2);
    });

    it("reparte el pozo Parimutuel proporcionalmente entre múltiples ganadores y bloquea doble cobro y perdedores", async function () {
      const { sistema, apostador1, apostador2, apostador3, externo, ethers, networkHelpers } =
        await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      // Opción A: 1 ETH (apostador1) + 3 ETH (apostador2) = 4 ETH
      // Opción B: 6 ETH (apostador3)
      // Pozo total = 10 ETH; si gana A: apostador1 = 2.5 ETH, apostador2 = 7.5 ETH
      await sistema.connect(apostador1).apostar(1n, 1, { value: ethers.parseEther("1") });
      await sistema.connect(apostador2).apostar(1n, 1, { value: ethers.parseEther("3") });
      await sistema.connect(apostador3).apostar(1n, 2, { value: ethers.parseEther("6") });

      // Antes de resolver, no hay cobro disponible
      expect(await sistema.calcularReclamo(1n, apostador1.address)).to.deep.equal([0n, false, false, false]);
      await expect(sistema.connect(apostador1).reclamarPremio(1n))
        .to.be.revertedWithCustomError(sistema, "EstadoInvalido");

      await sistema.cerrarApuestas(1n);
      await sistema.resolverEvento(1n, 1);

      expect(await sistema.calcularReclamo(1n, apostador1.address)).to.deep.equal([
        ethers.parseEther("2.5"),
        true,
        false,
        false,
      ]);
      expect(await sistema.calcularReclamo(1n, apostador2.address)).to.deep.equal([
        ethers.parseEther("7.5"),
        true,
        false,
        false,
      ]);
      expect(await sistema.calcularReclamo(1n, apostador3.address)).to.deep.equal([0n, false, false, false]);

      // Ganador 1 reclama y su balance neto aumenta exactamente 2.5 ETH
      await expect(sistema.connect(apostador1).reclamarPremio(1n))
        .to.changeEtherBalances(ethers, [sistema, apostador1], [-ethers.parseEther("2.5"), ethers.parseEther("2.5")]);

      expect(await sistema.cobrado(1n, apostador1.address)).to.equal(true);
      expect(await sistema.calcularReclamo(1n, apostador1.address)).to.deep.equal([0n, false, true, false]);

      // Doble cobro rechazado
      await expect(sistema.connect(apostador1).reclamarPremio(1n))
        .to.be.revertedWithCustomError(sistema, "YaCobrado");

      // Ganador 2 reclama y emite PremioReclamado
      await expect(sistema.connect(apostador2).reclamarPremio(1n))
        .to.emit(sistema, "PremioReclamado")
        .withArgs(1n, apostador2.address, ethers.parseEther("7.5"), false);

      // Perdedor y cuenta sin apuestas son rechazados
      await expect(sistema.connect(apostador3).reclamarPremio(1n))
        .to.be.revertedWithCustomError(sistema, "ApuestaPerdedora");

      await expect(sistema.connect(externo).reclamarPremio(1n))
        .to.be.revertedWithCustomError(sistema, "SinApuestas");
    });

    it("aplica multiplicación antes de división para conservar precisión en wei (dust seguro)", async function () {
      const { sistema, apostador1, apostador2, apostador3, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      // Opción A: 1 wei + 2 wei = 3 wei; Opción B: 1 wei; Total = 4 wei
      // Ganador 1 (1 wei): (1 * 4) / 3 = 1 wei
      // Ganador 2 (2 wei): (2 * 4) / 3 = 2 wei
      // Queda 1 wei de dust en el contrato sin perder solvencia
      await sistema.connect(apostador1).apostar(1n, 1, { value: 1n });
      await sistema.connect(apostador2).apostar(1n, 1, { value: 2n });
      await sistema.connect(apostador3).apostar(1n, 2, { value: 1n });

      await sistema.cerrarApuestas(1n);
      await sistema.resolverEvento(1n, 1);

      await expect(sistema.connect(apostador1).reclamarPremio(1n))
        .to.changeEtherBalances(ethers, [sistema, apostador1], [-1n, 1n]);

      await expect(sistema.connect(apostador2).reclamarPremio(1n))
        .to.changeEtherBalances(ethers, [sistema, apostador2], [-2n, 2n]);

      expect(await ethers.provider.getBalance(await sistema.getAddress())).to.equal(1n);
    });

    it("reembolsa el 100 % de lo apostado en ambas opciones cuando el evento es cancelado (RF-10, RF-18)", async function () {
      const { sistema, apostador1, apostador2, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      const apuestaA = ethers.parseEther("1.25");
      const apuestaB = ethers.parseEther("0.75");
      await sistema.connect(apostador1).apostar(1n, 1, { value: apuestaA });
      await sistema.connect(apostador1).apostar(1n, 2, { value: apuestaB });
      await sistema.connect(apostador2).apostar(1n, 2, { value: ethers.parseEther("2") });

      await expect(sistema.cancelarEvento(1n))
        .to.emit(sistema, "EventoCancelado")
        .withArgs(1n);

      expect(await sistema.calcularReclamo(1n, apostador1.address)).to.deep.equal([
        apuestaA + apuestaB,
        true,
        false,
        true,
      ]);

      await expect(sistema.connect(apostador1).reclamarPremio(1n))
        .to.emit(sistema, "PremioReclamado")
        .withArgs(1n, apostador1.address, apuestaA + apuestaB, true);

      await expect(sistema.connect(apostador2).reclamarPremio(1n))
        .to.changeEtherBalances(ethers, [sistema, apostador2], [-ethers.parseEther("2"), ethers.parseEther("2")]);
    });

    it("permite cancelar un evento que ya estaba en estado CERRADO y reembolsa el 100 % (RF-10)", async function () {
      const { sistema, apostador1, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      const monto = ethers.parseEther("1.0");
      await sistema.connect(apostador1).apostar(1n, 1, { value: monto });
      await sistema.cerrarApuestas(1n);

      await expect(sistema.cancelarEvento(1n))
        .to.emit(sistema, "EventoCancelado")
        .withArgs(1n);

      await expect(sistema.connect(apostador1).reclamarPremio(1n))
        .to.changeEtherBalances(ethers, [sistema, apostador1], [-monto, monto]);
    });

    it("reembolsa el 100 % cuando el evento resuelto no tuvo apuestas en la opción ganadora (RF-18)", async function () {
      const { sistema, apostador1, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      const monto = ethers.parseEther("1.5");
      await sistema.connect(apostador1).apostar(1n, 1, { value: monto });

      await sistema.cerrarApuestas(1n);
      await sistema.resolverEvento(1n, 2); // Nadie apostó a la opción 2

      expect(await sistema.calcularReclamo(1n, apostador1.address)).to.deep.equal([monto, true, false, true]);

      await expect(sistema.connect(apostador1).reclamarPremio(1n))
        .to.emit(sistema, "PremioReclamado")
        .withArgs(1n, apostador1.address, monto, true);
    });
  });

  describe("Seguridad en retiros: fallo recuperable y reentrancia (RF-29)", function () {
    it("revierte el estado si falla la transferencia de ETH y permite volver a reclamar después", async function () {
      const { sistema, apostador2, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      const receptor = await ethers.deployContract("ReceptorPrueba", [await sistema.getAddress()]);
      await receptor.apostarDesdeContrato(1n, 1, { value: ethers.parseEther("1") });
      await sistema.connect(apostador2).apostar(1n, 2, { value: ethers.parseEther("1") });

      await sistema.cerrarApuestas(1n);
      await sistema.resolverEvento(1n, 1);

      // 1. Simular rechazo de recepción de ETH
      await receptor.configurarRechazo(true);
      await expect(receptor.reclamarDesdeContrato(1n))
        .to.be.revertedWithCustomError(sistema, "TransferenciaFallida");

      // Debe seguir sin marcarse como cobrado
      expect(await sistema.cobrado(1n, await receptor.getAddress())).to.equal(false);

      // 2. Habilitar recepción y reintentar cobro
      await receptor.configurarRechazo(false);
      await expect(receptor.reclamarDesdeContrato(1n))
        .to.changeEtherBalances(ethers, [sistema, receptor], [-ethers.parseEther("2"), ethers.parseEther("2")]);

      expect(await sistema.cobrado(1n, await receptor.getAddress())).to.equal(true);
    });

    it("bloquea ataques de reentrancia mediante ReentrancyGuard", async function () {
      const { sistema, apostador2, ethers, networkHelpers } = await desplegarContrato();
      await crearEventoFuturo(sistema, ethers, networkHelpers);

      const atacante = await ethers.deployContract("ReceptorPrueba", [await sistema.getAddress()]);
      await atacante.apostarDesdeContrato(1n, 1, { value: ethers.parseEther("1") });
      await sistema.connect(apostador2).apostar(1n, 2, { value: ethers.parseEther("3") });

      await sistema.cerrarApuestas(1n);
      await sistema.resolverEvento(1n, 1);

      await atacante.configurarReentrancia(true, 1n);

      // El intento de reentrancia hace fallar el callback y TransferenciaFallida revierte toda la tx
      await expect(atacante.reclamarDesdeContrato(1n))
        .to.be.revertedWithCustomError(sistema, "TransferenciaFallida");

      expect(await ethers.provider.getBalance(await sistema.getAddress())).to.equal(ethers.parseEther("4"));
    });
  });
});
