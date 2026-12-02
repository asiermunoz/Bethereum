import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { ContractFactory, JsonRpcProvider } from "ethers";

const artifactPath = new URL(
  "../artifacts/contracts/SistemaApuestas.sol/SistemaApuestas.json",
  import.meta.url,
);
const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));
const deploymentPath = "/deployment/deployment.json";
const provider = new JsonRpcProvider(process.env.ANVIL_RPC_URL);
const { chainId } = await provider.getNetwork();

const previous = existsSync(deploymentPath)
  ? JSON.parse(readFileSync(deploymentPath, "utf8"))
  : null;

if (
  previous?.chainId === Number(chainId) &&
  (await provider.getCode(previous.address)) === artifact.deployedBytecode
) {
  console.log(`Contrato disponible en ${previous.address}`);
} else {
  const signer = await provider.getSigner(0);
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const deployment = { chainId: Number(chainId), address, abi: artifact.abi };
  const temporaryPath = `${deploymentPath}.tmp`;
  writeFileSync(temporaryPath, JSON.stringify(deployment, null, 2) + "\n");
  renameSync(temporaryPath, deploymentPath);
  console.log(`Contrato desplegado en ${address}`);
}
