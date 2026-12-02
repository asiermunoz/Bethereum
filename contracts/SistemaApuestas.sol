// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title SistemaApuestas
/// @notice Contrato Parimutuel con custodia en escrow, rol de Árbitro (Ownable) y patrón Pull con ReentrancyGuard.
contract SistemaApuestas is Ownable, ReentrancyGuard {
    enum EstadoEvento {
        ABIERTO,
        CERRADO,
        RESUELTO,
        CANCELADO
    }

    struct Evento {
        uint256 id;
        string descripcion;
        string opcionA;
        string opcionB;
        uint256 fechaLimite;
        uint256 pozoOpcionA;
        uint256 pozoOpcionB;
        uint8 opcionGanadora; // 0 = Sin definir, 1 = Opción A, 2 = Opción B
        EstadoEvento estado;
    }

    uint256 public totalEventos;

    mapping(uint256 => Evento) public eventos;
    mapping(uint256 => mapping(address => mapping(uint8 => uint256))) public apuestas;
    mapping(uint256 => mapping(address => bool)) public cobrado;

    event EventoCreado(
        uint256 indexed idEvento,
        string descripcion,
        string opcionA,
        string opcionB,
        uint256 fechaLimite
    );
    event ApuestaRegistrada(
        uint256 indexed idEvento,
        address indexed apostador,
        uint8 opcion,
        uint256 monto
    );
    event ApuestasCerradas(uint256 indexed idEvento);
    event EventoResuelto(uint256 indexed idEvento, uint8 opcionGanadora);
    event EventoCancelado(uint256 indexed idEvento);
    event PremioReclamado(
        uint256 indexed idEvento,
        address indexed apostador,
        uint256 monto,
        bool esReembolso
    );

    error EventoInexistente(uint256 idEvento);
    error DescripcionVacia();
    error OpcionesInvalidas();
    error FechaLimiteInvalida();
    error EstadoInvalido(EstadoEvento estadoActual);
    error PlazoVencido();
    error OpcionInvalida(uint8 opcion);
    error MontoCero();
    error NoEsResolvible();
    error YaCobrado();
    error SinApuestas();
    error ApuestaPerdedora();
    error TransferenciaFallida();

    modifier eventoExiste(uint256 idEvento) {
        if (idEvento == 0 || idEvento > totalEventos) {
            revert EventoInexistente(idEvento);
        }
        _;
    }

    constructor() Ownable(msg.sender) {}

    /// @notice Crea un nuevo evento deportivo binario en estado ABIERTO.
    function crearEvento(
        string calldata descripcion,
        string calldata opcionA,
        string calldata opcionB,
        uint256 fechaLimite
    ) external onlyOwner returns (uint256 idEvento) {
        if (bytes(descripcion).length == 0) {
            revert DescripcionVacia();
        }
        if (bytes(opcionA).length == 0 || bytes(opcionB).length == 0) {
            revert OpcionesInvalidas();
        }
        if (fechaLimite <= block.timestamp) {
            revert FechaLimiteInvalida();
        }

        totalEventos += 1;
        idEvento = totalEventos;

        eventos[idEvento] = Evento({
            id: idEvento,
            descripcion: descripcion,
            opcionA: opcionA,
            opcionB: opcionB,
            fechaLimite: fechaLimite,
            pozoOpcionA: 0,
            pozoOpcionB: 0,
            opcionGanadora: 0,
            estado: EstadoEvento.ABIERTO
        });

        emit EventoCreado(idEvento, descripcion, opcionA, opcionB, fechaLimite);
    }

    /// @notice Registra una apuesta en ETH para la opción 1 (A) o 2 (B) de un evento abierto.
    function apostar(uint256 idEvento, uint8 opcion) external payable eventoExiste(idEvento) {
        Evento storage ev = eventos[idEvento];
        if (ev.estado != EstadoEvento.ABIERTO) {
            revert EstadoInvalido(ev.estado);
        }
        if (block.timestamp >= ev.fechaLimite) {
            revert PlazoVencido();
        }
        if (msg.value == 0) {
            revert MontoCero();
        }
        if (opcion != 1 && opcion != 2) {
            revert OpcionInvalida(opcion);
        }

        if (opcion == 1) {
            ev.pozoOpcionA += msg.value;
        } else {
            ev.pozoOpcionB += msg.value;
        }

        apuestas[idEvento][msg.sender][opcion] += msg.value;

        emit ApuestaRegistrada(idEvento, msg.sender, opcion, msg.value);
    }

    /// @notice Cierra manualmente la recepción de apuestas antes de la fecha límite.
    function cerrarApuestas(uint256 idEvento) external onlyOwner eventoExiste(idEvento) {
        Evento storage ev = eventos[idEvento];
        if (ev.estado != EstadoEvento.ABIERTO) {
            revert EstadoInvalido(ev.estado);
        }

        ev.estado = EstadoEvento.CERRADO;
        emit ApuestasCerradas(idEvento);
    }

    /// @notice Fija la opción ganadora (1 o 2) si el evento está cerrado o ya venció su fecha límite.
    function resolverEvento(uint256 idEvento, uint8 opcionGanadora) external onlyOwner eventoExiste(idEvento) {
        if (opcionGanadora != 1 && opcionGanadora != 2) {
            revert OpcionInvalida(opcionGanadora);
        }

        Evento storage ev = eventos[idEvento];
        if (ev.estado == EstadoEvento.RESUELTO || ev.estado == EstadoEvento.CANCELADO) {
            revert EstadoInvalido(ev.estado);
        }
        if (ev.estado != EstadoEvento.CERRADO && block.timestamp < ev.fechaLimite) {
            revert NoEsResolvible();
        }

        ev.opcionGanadora = opcionGanadora;
        ev.estado = EstadoEvento.RESUELTO;

        emit EventoResuelto(idEvento, opcionGanadora);
    }

    /// @notice Cancela un evento abierto o cerrado para habilitar el reembolso del 100 %.
    function cancelarEvento(uint256 idEvento) external onlyOwner eventoExiste(idEvento) {
        Evento storage ev = eventos[idEvento];
        if (ev.estado == EstadoEvento.RESUELTO || ev.estado == EstadoEvento.CANCELADO) {
            revert EstadoInvalido(ev.estado);
        }

        ev.estado = EstadoEvento.CANCELADO;
        emit EventoCancelado(idEvento);
    }

    /// @notice Retira el premio Parimutuel o el reembolso correspondiente siguiendo Checks-Effects-Interactions.
    function reclamarPremio(uint256 idEvento) external nonReentrant eventoExiste(idEvento) {
        (uint256 monto, bool esReembolso) = _validarYCalcularPago(idEvento, msg.sender);

        cobrado[idEvento][msg.sender] = true;

        (bool exito, ) = payable(msg.sender).call{value: monto}("");
        if (!exito) {
            revert TransferenciaFallida();
        }

        emit PremioReclamado(idEvento, msg.sender, monto, esReembolso);
    }

    /// @notice Devuelve la estructura completa de un evento existente.
    function obtenerEvento(uint256 idEvento) external view eventoExiste(idEvento) returns (Evento memory) {
        return eventos[idEvento];
    }

    /// @notice Consulta el estado de cobro y el monto calculado para una billetera en un evento.
    function calcularReclamo(
        uint256 idEvento,
        address usuario
    ) external view eventoExiste(idEvento) returns (uint256 monto, bool disponible, bool yaCobrado, bool esReembolso) {
        if (cobrado[idEvento][usuario]) {
            return (0, false, true, false);
        }

        Evento storage ev = eventos[idEvento];
        if (ev.estado != EstadoEvento.RESUELTO && ev.estado != EstadoEvento.CANCELADO) {
            return (0, false, false, false);
        }

        (uint256 calculado, bool reembolso, bool elegible) = _calcularPagoSinRevertir(ev, idEvento, usuario);
        if (!elegible) {
            return (0, false, false, false);
        }

        return (calculado, true, false, reembolso);
    }

    function _validarYCalcularPago(
        uint256 idEvento,
        address usuario
    ) internal view returns (uint256 monto, bool esReembolso) {
        Evento storage ev = eventos[idEvento];
        if (ev.estado != EstadoEvento.RESUELTO && ev.estado != EstadoEvento.CANCELADO) {
            revert EstadoInvalido(ev.estado);
        }
        if (cobrado[idEvento][usuario]) {
            revert YaCobrado();
        }

        uint256 apostadoA = apuestas[idEvento][usuario][1];
        uint256 apostadoB = apuestas[idEvento][usuario][2];
        if (apostadoA + apostadoB == 0) {
            revert SinApuestas();
        }

        bool elegible;
        (monto, esReembolso, elegible) = _calcularPagoSinRevertir(ev, idEvento, usuario);
        if (!elegible) {
            revert ApuestaPerdedora();
        }
    }

    function _calcularPagoSinRevertir(
        Evento storage ev,
        uint256 idEvento,
        address usuario
    ) internal view returns (uint256 monto, bool esReembolso, bool elegible) {
        uint256 apostadoA = apuestas[idEvento][usuario][1];
        uint256 apostadoB = apuestas[idEvento][usuario][2];
        uint256 totalUsuario = apostadoA + apostadoB;

        if (totalUsuario == 0) {
            return (0, false, false);
        }

        if (ev.estado == EstadoEvento.CANCELADO) {
            return (totalUsuario, true, true);
        }

        uint256 pozoGanador = ev.opcionGanadora == 1 ? ev.pozoOpcionA : ev.pozoOpcionB;
        if (pozoGanador == 0) {
            return (totalUsuario, true, true);
        }

        uint256 apuestaGanadoraUsuario = ev.opcionGanadora == 1 ? apostadoA : apostadoB;
        if (apuestaGanadoraUsuario == 0) {
            return (0, false, false);
        }

        uint256 pozoTotal = ev.pozoOpcionA + ev.pozoOpcionB;
        // Multiplicar antes de dividir evita truncamiento a cero en aritmética entera (wei).
        return ((apuestaGanadoraUsuario * pozoTotal) / pozoGanador, false, true);
    }
}
