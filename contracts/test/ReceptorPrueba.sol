// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface ISistemaApuestas {
    function apostar(uint256 idEvento, uint8 opcion) external payable;
    function reclamarPremio(uint256 idEvento) external;
}

/// @notice Contrato auxiliar de pruebas para verificar RF-29 (fallo recuperable de transferencia) y ReentrancyGuard.
contract ReceptorPrueba {
    ISistemaApuestas public immutable objetivo;
    bool public rechazarPagos;
    bool public intentarReentrancia;
    uint256 public eventoObjetivo;

    constructor(address _objetivo) {
        objetivo = ISistemaApuestas(_objetivo);
    }

    function configurarRechazo(bool _rechazar) external {
        rechazarPagos = _rechazar;
    }

    function configurarReentrancia(bool _activar, uint256 _idEvento) external {
        intentarReentrancia = _activar;
        eventoObjetivo = _idEvento;
    }

    function apostarDesdeContrato(uint256 idEvento, uint8 opcion) external payable {
        objetivo.apostar{value: msg.value}(idEvento, opcion);
    }

    function reclamarDesdeContrato(uint256 idEvento) external {
        objetivo.reclamarPremio(idEvento);
    }

    receive() external payable {
        if (rechazarPagos) {
            revert("Rechazo simulado");
        }
        if (intentarReentrancia) {
            intentarReentrancia = false;
            objetivo.reclamarPremio(eventoObjetivo);
        }
    }
}
