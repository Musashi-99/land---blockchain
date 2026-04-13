import { ethers } from "hardhat";
import fs from "fs";
import path from "path";

interface Deployment {
  contract: string;
  address: string;
  chainId: number;
  timestamp: string;
  txHash: string;
}

async function main() {
  console.log("🚀 Deploying Land Registry Contracts...\n");

  const [deployer] = await ethers.getSigners();
  console.log(`📤 Deployer: ${deployer.address}`);
  console.log(`💰 Balance: ${ethers.formatEther(await deployer.provider.getBalance(deployer.address))} MATIC\n`);

  const deployments: Deployment[] = [];

  // Deploy AccessControl first (base contract)
  console.log("1️⃣ Deploying AccessControl...");
  const AccessControl = await ethers.getContractFactory("AccessControl");
  const accessControl = await AccessControl.deploy();
  await accessControl.waitForDeployment();
  const accessControlAddress = await accessControl.getAddress();
  console.log(`   ✅ AccessControl: ${accessControlAddress}`);
  deployments.push({
    contract: "AccessControl",
    address: accessControlAddress,
    chainId: (await ethers.provider.getNetwork()).chainId,
    timestamp: new Date().toISOString(),
    txHash: accessControl.deploymentTransaction()?.hash || ""
  });

  // Deploy LandRegistry
  console.log("2️⃣ Deploying LandRegistry...");
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const landRegistry = await LandRegistry.deploy();
  await landRegistry.waitForDeployment();
  const landRegistryAddress = await landRegistry.getAddress();
  console.log(`   ✅ LandRegistry: ${landRegistryAddress}`);
  deployments.push({
    contract: "LandRegistry",
    address: landRegistryAddress,
    chainId: (await ethers.provider.getNetwork()).chainId,
    timestamp: new Date().toISOString(),
    txHash: landRegistry.deploymentTransaction()?.hash || ""
  });

  // Deploy LandTransfer
  console.log("3️⃣ Deploying LandTransfer...");
  const LandTransfer = await ethers.getContractFactory("LandTransfer");
  const landTransfer = await LandTransfer.deploy();
  await landTransfer.waitForDeployment();
  const landTransferAddress = await landTransfer.getAddress();
  console.log(`   ✅ LandTransfer: ${landTransferAddress}`);
  deployments.push({
    contract: "LandTransfer",
    address: landTransferAddress,
    chainId: (await ethers.provider.getNetwork()).chainId,
    timestamp: new Date().toISOString(),
    txHash: landTransfer.deploymentTransaction()?.hash || ""
  });

  // Deploy EncumbranceCert
  console.log("4️⃣ Deploying EncumbranceCert...");
  const EncumbranceCert = await ethers.getContractFactory("EncumbranceCert");
  const encumbranceCert = await EncumbranceCert.deploy();
  await encumbranceCert.waitForDeployment();
  const encumbranceCertAddress = await encumbranceCert.getAddress();
  console.log(`   ✅ EncumbranceCert: ${encumbranceCertAddress}`);
  deployments.push({
    contract: "EncumbranceCert",
    address: encumbranceCertAddress,
    chainId: (await ethers.provider.getNetwork()).chainId,
    timestamp: new Date().toISOString(),
    txHash: encumbranceCert.deploymentTransaction()?.hash || ""
  });

  console.log("\n✅ All contracts deployed successfully!\n");

  // Save deployment addresses
  const network = await ethers.provider.getNetwork();
  const chainId = network.chainId;
  
  const deploymentData = {
    network: network.name || "localhost",
    chainId: Number(chainId),
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      AccessControl: accessControlAddress,
      LandRegistry: landRegistryAddress,
      LandTransfer: landTransferAddress,
      EncumbranceCert: encumbranceCertAddress,
    }
  };

  const deploymentPath = path.join(__dirname, "../deployments.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentData, null, 2));
  console.log(`📁 Saved to: deploymentPath`);

  console.log("\n📋 Contract Addresses:");
  console.log(`   AccessControl: ${accessControlAddress}`);
  console.log(`   LandRegistry: ${landRegistryAddress}`);
  console.log(`   LandTransfer: ${landTransferAddress}`);
  console.log(`   EncumbranceCert: ${encumbranceCertAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });