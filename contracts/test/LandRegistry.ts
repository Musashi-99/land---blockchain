import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/fixture";

describe("LandRegistry", () => {
  const SURVEY_NUMBER = "MH-PUN-234-56A";
  const DISTRICT = "Pune";
  const STATE = "Maharashtra";
  const IPFS_CID = "QmSample123";
  const DOCUMENT_HASH = ethers.id("sample-document-content");
  const AADHAAR_HASH = ethers.id("123456789012");

  async function deploy() {
    const [deployer, officer, user1, user2] = await ethers.getSigners();

    const AccessControl = await ethers.getContractFactory("AccessControl");
    const accessControl = await AccessControl.deploy();

    const LandRegistry = await ethers.getContractFactory("LandRegistry");
    const landRegistry = await LandRegistry.deploy();

    // Grant Officer role to officer
    await accessControl.grantOfficer(officer.address);

    return { landRegistry, accessControl, deployer, officer, user1, user2 };
  }

  describe("registerLand", () => {
    it("should register land with valid survey number", async () => {
      const { landRegistry, officer } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      const parcel = await landRegistry.getParcel(SURVEY_NUMBER);
      expect(parcel.surveyNumber).to.equal(SURVEY_NUMBER);
      expect(parcel.district).to.equal(DISTRICT);
      expect(parcel.state).to.equal(STATE);
      expect(parcel.ipfsCID).to.equal(IPFS_CID);
      expect(parcel.currentOwner).to.equal(officer.address);
      expect(parcel.isActive).to.equal(true);
    });

    it("should reject duplicate survey number", async () => {
      const { landRegistry, officer } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      await expect(
        landRegistry.connect(officer).registerLand(
          SURVEY_NUMBER,
          DISTRICT,
          STATE,
          IPFS_CID,
          DOCUMENT_HASH,
          AADHAAR_HASH
        )
      ).to.be.revertedWith("LandRegistry: survey number already registered");
    });

    it("should reject registration from non-officer", async () => {
      const { landRegistry, user1 } = await loadFixture(deploy);

      await expect(
        landRegistry.connect(user1).registerLand(
          SURVEY_NUMBER,
          DISTRICT,
          STATE,
          IPFS_CID,
          DOCUMENT_HASH,
          AADHAAR_HASH
        )
      ).to.be.revertedWithCustomError(landRegistry, "AccessControlUnauthorizedAccount");
    });
  });

  describe("transferOwnership", () => {
    it("should transfer ownership successfully", async () => {
      const { landRegistry, officer, user1, user2 } = await loadFixture(deploy);

      // Register land to officer
      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      // Transfer to user1
      const newAadhaarHash = ethers.id("987654321098");
      await landRegistry.connect(officer).transferOwnership(
        SURVEY_NUMBER,
        user1.address,
        newAadhaarHash,
        ethers.parseEther("1")
      );

      const parcel = await landRegistry.getParcel(SURVEY_NUMBER);
      expect(parcel.currentOwner).to.equal(user1.address);
      expect(parcel.aadhaarHashOwner).to.equal(newAadhaarHash);
    });

    it("should reject transfer from non-owner", async () => {
      const { landRegistry, officer, user1, user2 } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      await expect(
        landRegistry.connect(user1).transferOwnership(
          SURVEY_NUMBER,
          user2.address,
          ethers.id("111"),
          ethers.parseEther("1")
        )
      ).to.be.revertedWith("LandRegistry: not the owner");
    });

    it("should reject transfer of frozen parcel", async () => {
      const { landRegistry, officer } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      // Freeze the parcel
      await landRegistry.freezeParcel(SURVEY_NUMBER, "Fraud detected");

      await expect(
        landRegistry.connect(officer).transferOwnership(
          SURVEY_NUMBER,
          officer.address,
          AADHAAR_HASH,
          ethers.parseEther("1")
        )
      ).to.be.revertedWith("LandRegistry: parcel is frozen");
    });
  });

  describe("verifyDocument", () => {
    it("should verify valid document hash", async () => {
      const { landRegistry, officer } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      const isValid = await landRegistry.verifyDocument(SURVEY_NUMBER, DOCUMENT_HASH);
      expect(isValid).to.equal(true);
    });

    it("should reject invalid document hash", async () => {
      const { landRegistry, officer } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      const isValid = await landRegistry.verifyDocument(SURVEY_NUMBER, ethers.id("wrong-hash"));
      expect(isValid).to.equal(false);
    });
  });

  describe("freezeParcel", () => {
    it("should freeze parcel", async () => {
      const { landRegistry, officer } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      await landRegistry.freezeParcel(SURVEY_NUMBER, "Suspicious activity");

      const parcel = await landRegistry.getParcel(SURVEY_NUMBER);
      expect(parcel.isFrozen).to.equal(true);
    });

    it("should unfreeze parcel", async () => {
      const { landRegistry, officer } = await loadFixture(deploy);

      await landRegistry.connect(officer).registerLand(
        SURVEY_NUMBER,
        DISTRICT,
        STATE,
        IPFS_CID,
        DOCUMENT_HASH,
        AADHAAR_HASH
      );

      await landRegistry.freezeParcel(SURVEY_NUMBER, "Suspicious activity");
      await landRegistry.unfreezeParcel(SURVEY_NUMBER);

      const parcel = await landRegistry.getParcel(SURVEY_NUMBER);
      expect(parcel.isFrozen).to.equal(false);
    });
  });
});