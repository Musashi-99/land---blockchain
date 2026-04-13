import { ethers, Contract, JsonRpcProvider, formatEther, parseEther } from 'ethers';
import { AppError } from '../middleware/errorHandler';

const PRIVATE_KEY = process.env.PRIVATE_KEY || '';
const RPC_URL = process.env.POLYGON_RPC_URL || 'https://rpc-mumbai.polygon.io';
const LAND_REGISTRY_ADDRESS = process.env.LAND_REGISTRY_ADDRESS || '';
const LAND_TRANSFER_ADDRESS = process.env.LAND_TRANSFER_ADDRESS || '';

function validateBlockchainSecrets(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    if (!PRIVATE_KEY) {
      throw new Error('PRIVATE_KEY must be configured for blockchain operations');
    }
    if (PRIVATE_KEY.length < 64) {
      throw new Error('PRIVATE_KEY must be a valid 64-character hex private key');
    }
  } else if (!PRIVATE_KEY) {
    console.warn('⚠️  WARNING: PRIVATE_KEY not configured. Blockchain operations will fail!');
  }
}

// Contract ABIs (minimal for interaction)
const LAND_REGISTRY_ABI = [
  "function registerLand(string surveyNumber, string district, string state, string ipfsCID, bytes32 documentHash, bytes32 aadhaarHash)",
  "function transferOwnership(string surveyNumber, address newOwner, bytes32 newOwnerAadhaarHash, uint256 salePrice)",
  "function verifyDocument(string surveyNumber, bytes32 hash) view returns (bool)",
  "function getTransferHistory(string surveyNumber) view returns (tuple address from, address to, bytes32 aadhaarHashFrom, bytes32 aadhaarHashTo, uint256 salePrice, uint256 timestamp, address approvedBy[])",
  "function freezeParcel(string surveyNumber, string reason)",
  "function unfreezeParcel(string surveyNumber)",
  "function getParcel(string surveyNumber) view returns (tuple string surveyNumber, string district, string state, string ipfsCID, bytes32 documentHash, address currentOwner, bytes32 aadhaarHashOwner, uint256 registeredAt, uint256 lastTransferAt, bool isActive, bool isFrozen)"
];

const LAND_TRANSFER_ABI = [
  "function initiateTransfer(string surveyNumber, address buyer, bytes32 buyerAadhaarHash) returns (bytes32)",
  "function sellerSign(bytes32 transferId)",
  "function buyerSign(bytes32 transferId)",
  "function officerApprove(bytes32 transferId)",
  "function executeTransfer(bytes32 transferId)",
  "function cancelTransfer(bytes32 transferId, string reason)",
  "function getTransferRequest(bytes32 transferId) view returns (tuple string surveyNumber, address seller, address buyer, bytes32 buyerAadhaarHash, uint256 sellerSignedAt, uint256 buyerSignedAt, uint256 officerApprovedAt, uint256 createdAt, uint256 expiresAt, bool executed, bool cancelled)",
  "function isTransferComplete(bytes32 transferId) view returns (bool)"
];

interface BlockchainConfig {
  rpcUrl: string;
  privateKey: string;
  contractAddresses: {
    LandRegistry: string;
    LandTransfer: string;
    EncumbranceCert: string;
  };
}

// Circuit breaker state
let circuitBreakerState = {
  failures: 0,
  lastFailure: 0,
  isOpen: false
};

const FAILURE_THRESHOLD = 5;
const RESET_TIMEOUT = 30000; // 30 seconds

/**
 * Get blockchain provider with circuit breaker
 */
function getProvider(): JsonRpcProvider {
  // Check circuit breaker
  if (circuitBreakerState.isOpen) {
    if (Date.now() - circuitBreakerState.lastFailure > RESET_TIMEOUT) {
      // Try to reset
      circuitBreakerState.isOpen = false;
      circuitBreakerState.failures = 0;
    } else {
      throw new AppError('Blockchain service temporarily unavailable', 503);
    }
  }

  const provider = new JsonRpcProvider(RPC_URL);
  
  return provider;
}

/**
 * Get signer wallet
 */
function getSigner(): ethers.Wallet {
  if (!PRIVATE_KEY) {
    throw new AppError('PRIVATE_KEY not configured', 500);
  }
  if (PRIVATE_KEY.length < 64) {
    throw new AppError('PRIVATE_KEY must be a valid 64-character hex private key', 500);
  }
  const provider = getProvider();
  return new ethers.Wallet(PRIVATE_KEY, provider);
}

/**
 * Get LandRegistry contract
 */
function getLandRegistry(): Contract {
  const config = getConfig();
  const signer = getSigner();
  return new Contract(config.contractAddresses.LandRegistry, LAND_REGISTRY_ABI, signer);
}

/**
 * Get LandTransfer contract
 */
function getLandTransfer(): Contract {
  const config = getConfig();
  const signer = getSigner();
  return new Contract(config.contractAddresses.LandTransfer, LAND_TRANSFER_ABI, signer);
}

/**
 * Get blockchain config
 */
function getConfig(): BlockchainConfig {
  return {
    rpcUrl: RPC_URL,
    privateKey: PRIVATE_KEY,
    contractAddresses: {
      LandRegistry: LAND_REGISTRY_ADDRESS,
      LandTransfer: LAND_TRANSFER_ADDRESS,
      EncumbranceCert: process.env.ENCUMBRANCE_CERT_ADDRESS || ''
    }
  };
}

/**
 * Track failure for circuit breaker
 */
function trackFailure(): void {
  circuitBreakerState.failures++;
  circuitBreakerState.lastFailure = Date.now();
  
  if (circuitBreakerState.failures >= FAILURE_THRESHOLD) {
    circuitBreakerState.isOpen = true;
    console.error('🔴 Circuit breaker OPEN - blockchain RPC failing');
  }
}

/**
 * Track success for circuit breaker
 */
function trackSuccess(): void {
  circuitBreakerState.failures = 0;
  circuitBreakerState.isOpen = false;
}

// ============ LandRegistry Functions ============

/**
 * Register land on blockchain
 */
export async function registerLandOnChain(params: {
  surveyNumber: string;
  district: string;
  state: string;
  ipfsCID: string;
  documentHash: string;
  aadhaarHash: string;
}): Promise<{ txHash: string; blockNumber: number }> {
  try {
    const contract = getLandRegistry();
    
    const tx = await contract.registerLand(
      params.surveyNumber,
      params.district,
      params.state,
      params.ipfsCID,
      params.documentHash,
      params.aadhaarHash
    );
    
    const receipt = await tx.wait(2);
    trackSuccess();
    
    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber
    };
  } catch (error: any) {
    trackFailure();
    console.error('❌ registerLandOnChain error:', error.message);
    throw new AppError(`Failed to register land: ${error.message}`, 500);
  }
}

/**
 * Transfer ownership on blockchain
 */
export async function transferOwnershipOnChain(params: {
  surveyNumber: string;
  newOwner: string;
  newOwnerAadhaarHash: string;
  salePrice: string;
}): Promise<{ txHash: string; blockNumber: number }> {
  try {
    const contract = getLandRegistry();
    
    const tx = await contract.transferOwnership(
      params.surveyNumber,
      params.newOwner,
      params.newOwnerAadhaarHash,
      parseEther(params.salePrice)
    );
    
    const receipt = await tx.wait(2);
    trackSuccess();
    
    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber
    };
  } catch (error: any) {
    trackFailure();
    console.error('❌ transferOwnershipOnChain error:', error.message);
    throw new AppError(`Failed to transfer ownership: ${error.message}`, 500);
  }
}

/**
 * Verify document hash on blockchain
 */
export async function verifyDocumentOnChain(params: {
  surveyNumber: string;
  documentHash: string;
}): Promise<boolean> {
  try {
    const contract = getLandRegistry();
    const result = await contract.verifyDocument(
      params.surveyNumber,
      params.documentHash
    );
    trackSuccess();
    
    return result;
  } catch (error: any) {
    trackFailure();
    console.error('❌ verifyDocumentOnChain error:', error.message);
    throw new AppError(`Failed to verify document: ${error.message}`, 500);
  }
}

/**
 * Freeze parcel on blockchain
 */
export async function freezeParcelOnChain(params: {
  surveyNumber: string;
  reason: string;
}): Promise<{ txHash: string }> {
  try {
    const contract = getLandRegistry();
    
    const tx = await contract.freezeParcel(params.surveyNumber, params.reason);
    const receipt = await tx.wait(2);
    trackSuccess();
    
    return { txHash: receipt.hash };
  } catch (error: any) {
    trackFailure();
    throw new AppError(`Failed to freeze parcel: ${error.message}`, 500);
  }
}

// ============ LandTransfer Functions ============

/**
 * Initiate transfer on blockchain
 */
export async function initiateTransferOnChain(params: {
  surveyNumber: string;
  buyer: string;
  buyerAadhaarHash: string;
}): Promise<{ transferId: string; txHash: string }> {
  try {
    const contract = getLandTransfer();
    
    const tx = await contract.initiateTransfer(
      params.surveyNumber,
      params.buyer,
      params.buyerAadhaarHash
    );
    
    const receipt = await tx.wait(1);
    trackSuccess();
    
    // Calculate transferId from events
    const transferId = ethers.keccak256(
      ethers.solidityPacked(
        ['string', 'address', 'address', 'uint256'],
        [params.surveyNumber, params.buyer, receipt.from, receipt.timestamp]
      )
    );
    
    return {
      transferId,
      txHash: receipt.hash
    };
  } catch (error: any) {
    trackFailure();
    throw new AppError(`Failed to initiate transfer: ${error.message}`, 500);
  }
}

/**
 * Execute transfer on blockchain
 */
export async function executeTransferOnChain(transferId: string): Promise<{ txHash: string }> {
  try {
    const contract = getLandTransfer();
    
    const tx = await contract.executeTransfer(transferId);
    const receipt = await tx.wait(2);
    trackSuccess();
    
    return { txHash: receipt.hash };
  } catch (error: any) {
    trackFailure();
    throw new AppError(`Failed to execute transfer: ${error.message}`, 500);
  }
}

/**
 * Get blockchain status
 */
export async function getBlockchainStatus(): Promise<{
  connected: boolean;
  blockNumber: number;
  gasPrice: string;
}> {
  try {
    const provider = getProvider();
    const blockNumber = await provider.getBlockNumber();
    const feeData = await provider.getFeeData();
    
    trackSuccess();
    
    return {
      connected: true,
      blockNumber,
      gasPrice: formatEther(feeData.gasPrice || 0)
    };
  } catch (error) {
    trackFailure();
    return {
      connected: false,
      blockNumber: 0,
      gasPrice: '0'
    };
  }
}