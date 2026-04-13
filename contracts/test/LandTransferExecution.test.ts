import { describe, it, expect, beforeEach, beforeAll } from '@jest/globals';
import { ethers } from 'ethers';
import { LandRegistry } from '../typechain-types/contracts/LandRegistry.sol';
import { LandTransfer } from '../typechain-types/contracts/LandTransfer.sol';

describe('LandTransfer - Blockchain Execution', () => {
  let landRegistry: LandRegistry;
  let landTransfer: LandTransfer;
  let owner: ethers.Signer;
  let officer: ethers.Signer;
  let seller: ethers.Signer;
  let buyer: ethers.Signer;
  let bankAgent: ethers.Signer;

  beforeEach(async () => {
    const signers = await ethers.getSigners();
    owner = signers[0];
    officer = signers[1];
    seller = signers[2];
    buyer = signers[3];
    bankAgent = signers[4];

    const AccessControl = await ethers.getContractFactory('AccessControl');
    const LandRegistryFactory = await ethers.getContractFactory('LandRegistry');
    const LandTransferFactory = await ethers.getContractFactory('LandTransfer');

    const accessControl = await AccessControl.connect(owner).deploy();
    landRegistry = await LandRegistryFactory.connect(owner).deploy();
    landTransfer = await LandTransferFactory.connect(owner).deploy();

    await landRegistry.grantOfficer(await officer.getAddress());
  });

  describe('executeTransfer', () => {
    it('should execute transfer and update LandRegistry ownership', async () => {
      const surveyNumber = 'TEST-PARCEL-001';
      const sellerAddress = await seller.getAddress();
      const buyerAddress = await buyer.getAddress();
      const officerAddress = await officer.getAddress();

      await landRegistry.connect(officer).registerLand(
        surveyNumber,
        'Pune',
        'Maharashtra',
        'QmTest123',
        ethers.id('doc-hash'),
        ethers.id('aadhaar-seller')
      );

      const tx = await landTransfer.connect(seller).initiateTransfer(
        surveyNumber,
        buyerAddress,
        ethers.id('aadhaar-buyer')
      );
      const receipt = await tx.wait();
      const transferId = receipt.logs[0].topics[1];

      await landTransfer.connect(seller).sellerSign(transferId);
      await landTransfer.connect(buyer).buyerSign(transferId);
      await landTransfer.connect(officer).officerApprove(transferId);

      await landTransfer.connect(officer).executeTransfer(transferId);

      const parcel = await landRegistry.getParcel(surveyNumber);
      
      expect(parcel.currentOwner).toBe(buyerAddress);
    });
  });
});