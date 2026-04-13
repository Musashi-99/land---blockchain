import { ethers, EventLog } from 'ethers';
import crypto from 'crypto';
import { registerLandOnChain, getBlockchainStatus } from './blockchainService.js';

// In-memory indexer state (use Redis in production)
const indexerState = {
  lastBlock: 0,
  isProcessing: false,
  lockUntil: 0
};

const LOCK_TTL = 30000; // 30 seconds

/**
 * Acquire indexer lock (single instance)
 */
export async function acquireLock(): Promise<boolean> {
  if (indexerState.isProcessing && Date.now() < indexerState.lockUntil) {
    return false;
  }
  
  indexerState.isProcessing = true;
  indexerState.lockUntil = Date.now() + LOCK_TTL;
  return true;
}

/**
 * Release indexer lock
 */
export function releaseLock(): void {
  indexerState.isProcessing = false;
}

/**
 * Sync events from blockchain
 */
export async function syncEvents(fromBlock: number, toBlock: number): Promise<{
  totalEvents: number;
  landRegistered: number;
  transfers: number;
  frozen: number;
}> {
  if (!await acquireLock()) {
    console.log('⚠️ Indexer already running');
    return { totalEvents: 0, landRegistered: 0, transfers: 0, frozen: 0 };
  }

  try {
    const provider = new ethers.JsonRpcProvider(
      process.env.POLYGON_RPC_URL || 'https://rpc-mumbai.polygon.io'
    );

    // Process LandRegistered events
    const landRegistry = new ethers.Contract(
      process.env.LAND_REGISTRY_ADDRESS || '',
      [
        "event LandRegistered(string indexed surveyNumber, address indexed owner, uint256 timestamp)"
      ],
      provider
    );

    const registeredFilter = landRegistry.filters.LandRegistered();
    const registeredEvents = await landRegistry.queryFilter(registeredFilter, fromBlock, toBlock);

    // Process OwnershipTransferred events
    const transferFilter = landRegistry.filters.OwnershipTransferred();
    const transferEvents = await landRegistry.queryFilter(transferFilter, fromBlock, toBlock);

    // Process ParcelFrozen events  
    const frozenFilter = landRegistry.filters.ParcelFrozen();
    const frozenEvents = await landRegistry.queryFilter(frozenFilter, fromBlock, toBlock);

    indexerState.lastBlock = toBlock;

    console.log(`📥 Synced blocks ${fromBlock}-${toBlock}:`);
    console.log(`   - LandRegistered: ${registeredEvents.length}`);
    console.log(`   - OwnershipTransferred: ${transferEvents.length}`);
    console.log(`   - ParcelFrozen: ${frozenEvents.length}`);

    return {
      totalEvents: registeredEvents.length + transferEvents.length + frozenEvents.length,
      landRegistered: registeredEvents.length,
      transfers: transferEvents.length,
      frozen: frozenEvents.length
    };
  } catch (error) {
    console.error('❌ Indexer error:', error);
    throw error;
  } finally {
    releaseLock();
  }
}

/**
 * Get indexer status
 */
export function getIndexerStatus(): {
  lastBlock: number;
  isProcessing: boolean;
  blockchain: any;
} {
  return {
    lastBlock: indexerState.lastBlock,
    isProcessing: indexerState.isProcessing,
    blockchain: {} // Would get real blockchain status
  };
}