import { expect } from "chai";
import { Interface } from "ethers";
import { network } from "hardhat";
import { loadDeployment } from "../frontend/src/lib/ethereum/deployment.js";
import { parseContractError } from "../frontend/src/lib/ethereum/errors.js";
import {
  formatEth,
  isDeadlinePassed,
  shortenAddress,
  shortenHash,
} from "../frontend/src/lib/ethereum/format.js";
import { getOtterscanAddressUrl, getOtterscanTxUrl } from "../frontend/src/lib/ethereum/otterscan.js";
import { fetchAllEventos, fetchUserEventState } from "../frontend/src/lib/ethereum/contract.js";
import { isRealMetaMaskProvider, selectMetaMaskProvider } from "../frontend/src/lib/ethereum/provider.js";

describe("Frontend lib/ethereum", function () {
  it("carga deployment.json válido y rechaza respuestas inválidas", async function () {
    const valid = await loadDeployment(async () => ({
      ok: true,
      json: async () => ({
        chainId: "31337",
        address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
        abi: [],
      }),
    }));
    expect(valid.chainId).to.equal(31337);
    expect(valid.address).to.equal("0x5FbDB2315678afecb367f032d93F642f64180aa3");

    let failed = false;
    try {
      await loadDeployment(async () => ({ ok: false, status: 404 }));
    } catch {
      failed = true;
    }
    expect(failed).to.equal(true);
  });

  it("formatea direcciones, hashes, ETH y enlaces a Otterscan", function () {
    expect(shortenAddress("0x5FbDB2315678afecb367f032d93F642f64180aa3")).to.equal("0x5FbD...0aa3");
    expect(shortenHash("0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef")).to.equal(
      "0x12345678...abcdef",
    );
    expect(formatEth(1500000000000000000n)).to.equal("1.5");
    expect(formatEth(2000000000000000000n)).to.equal("2");
    expect(isDeadlinePassed(100, 100)).to.equal(true);
    expect(isDeadlinePassed(200, 100)).to.equal(false);

    expect(getOtterscanTxUrl("0xabc")).to.equal("http://127.0.0.1:5100/tx/0xabc");
    expect(getOtterscanAddressUrl("0xdef")).to.equal("http://127.0.0.1:5100/address/0xdef");
  });

  it("selecciona exclusivamente MetaMask mediante EIP-6963 y descarta Phantom", function () {
    const phantomMock = { isMetaMask: true, isPhantom: true };
    const metamaskMock = { isMetaMask: true };

    expect(isRealMetaMaskProvider(phantomMock)).to.equal(false);
    expect(isRealMetaMaskProvider(metamaskMock)).to.equal(true);

    const selected = selectMetaMaskProvider(
      [
        { info: { rdns: "app.phantom", name: "Phantom" }, provider: phantomMock },
        { info: { rdns: "io.metamask", name: "MetaMask" }, provider: metamaskMock },
      ],
      phantomMock,
    );
    expect(selected).to.equal(metamaskMock);

    // Si solo existe Phantom secuestrando window.ethereum, devuelve null
    expect(selectMetaMaskProvider([], phantomMock)).to.equal(null);
  });

  it("decodifica rechazos de MetaMask y errores personalizados del contrato (RF-24)", async function () {
    const { ethers } = await network.create();
    const factory = await ethers.getContractFactory("SistemaApuestas");
    const abi = JSON.parse(factory.interface.formatJson());
    const iface = new Interface(abi);

    expect(parseContractError({ code: 4001 }, abi)).to.include("rechazada en MetaMask");
    expect(parseContractError({ error: { code: 4001 }, shortMessage: "could not coalesce error" }, abi)).to.include(
      "rechazada en MetaMask",
    );
    expect(parseContractError({ code: "ACTION_REJECTED" }, abi)).to.include("rechazada en MetaMask");
    expect(parseContractError({ message: "insufficient funds for gas" }, abi)).to.include("Saldo insuficiente");

    const encodedPlazo = iface.encodeErrorResult("PlazoVencido");
    expect(parseContractError({ data: encodedPlazo }, abi)).to.include("plazo para apostar");

    const encodedPerdedora = iface.encodeErrorResult("ApuestaPerdedora");
    expect(parseContractError({ info: { error: { data: encodedPerdedora } } }, abi)).to.include(
      "opción perdedora",
    );

    const encodedOwner = iface.encodeErrorResult("OwnableUnauthorizedAccount", [
      "0x0000000000000000000000000000000000000001",
    ]);
    expect(parseContractError({ data: encodedOwner }, abi)).to.include("árbitro");
  });

  it("consulta eventos y estado de usuario desde el contrato desplegado (RF-04, RF-26, RF-28)", async function () {
    const { ethers } = await network.create();
    const [, apostador] = await ethers.getSigners();
    const sistema = await ethers.deployContract("SistemaApuestas");

    const latest = await ethers.provider.getBlock("latest");
    await sistema.crearEvento("Derby", "Local", "Visitante", BigInt(latest.timestamp + 3600));
    await sistema.connect(apostador).apostar(1n, 1, { value: ethers.parseEther("2") });

    const lista = await fetchAllEventos(sistema);
    expect(lista).to.have.lengthOf(1);
    expect(lista[0].descripcion).to.equal("Derby");
    expect(lista[0].pozoTotal).to.equal(ethers.parseEther("2"));

    const userState = await fetchUserEventState(sistema, 1, apostador.address);
    expect(userState.apuestaA).to.equal(ethers.parseEther("2"));
    expect(userState.apuestaB).to.equal(0n);
    expect(userState.reclamo.disponible).to.equal(false);

    await sistema.cerrarApuestas(1n);
    await sistema.resolverEvento(1n, 1);

    const userClaimState = await fetchUserEventState(sistema, 1, apostador.address);
    expect(userClaimState.reclamo.disponible).to.equal(true);
    expect(userClaimState.reclamo.monto).to.equal(ethers.parseEther("2"));
  });
});
