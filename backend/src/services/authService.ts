import { ethers } from 'ethers';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { prisma } from '../db/client.js';
import { AppError } from '../middleware/errorHandler.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

// In-memory OTP store (use Redis in production)
const otpStore = new Map<string, { otp: string; attempts: number; expiresAt: number }>();

export interface AuthUser {
  id: string;
  aadhaarHash: string;
  walletAddress: string | null;
  role: string;
  district: string | null;
  state: string | null;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/**
 * Hash Aadhaar number using keccak256
 */
function hashAadhaar(aadhaar: string): string {
  return ethers.id(aadhaar);
}

/**
 * Hash phone number
 */
function hashPhone(phone: string): string {
  return ethers.id(phone);
}

/**
 * Generate JWT tokens
 */
function generateTokens(user: AuthUser): TokenPair {
  const accessToken = jwt.sign(
    { 
      sub: user.id, 
      aadhaarHash: user.aadhaarHash,
      role: user.role 
    },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );

  const refreshToken = jwt.sign(
    { sub: user.id, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );

  return { accessToken, refreshToken };
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return {
      id: decoded.sub,
      aadhaarHash: decoded.aadhaarHash,
      walletAddress: decoded.walletAddress || null,
      role: decoded.role,
      district: decoded.district || null,
      state: decoded.state || null
    };
  } catch (error) {
    throw new AppError('Invalid or expired token', 401);
  }
}

/**
 * Request Aadhaar OTP (mock for development)
 */
export async function requestAadhaarOTP(aadhaar: string): Promise<{ txnId: string }> {
  const aadhaarHash = hashAadhaar(aadhaar);
  
  // Generate mock OTP
  const otp = '123456'; // In production, call UIDAI API
  const txnId = uuidv4();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  
  otpStore.set(txnId, { otp, attempts: 0, expiresAt });
  
  console.log(`📱 OTP for ${aadhaar.slice(-4)}: ${otp}`);
  
  return { txnId };
}

/**
 * Verify Aadhaar OTP and issue JWT
 */
export async function verifyAadhaarOTP(
  txnId: string,
  otp: string,
  walletAddress?: string
): Promise<TokenPair> {
  const stored = otpStore.get(txnId);
  
  if (!stored) {
    throw new AppError('Invalid transaction ID', 400);
  }
  
  if (Date.now() > stored.expiresAt) {
    otpStore.delete(txnId);
    throw new AppError('OTP expired', 400);
  }
  
  if (stored.otp !== otp) {
    stored.attempts++;
    if (stored.attempts >= 3) {
      otpStore.delete(txnId);
      throw new AppError('Too many attempts', 400);
    }
    throw new AppError('Invalid OTP', 400);
  }
  
  // OTP verified - get or create user
  // Note: In production, we'd get real aadhaar from OTP verification
  const aadhaarHash = hashAadhaar('XXXX12345678'); // Would come from UIDAI response
  
  let user = await prisma.user.findUnique({
    where: { aadhaarHash }
  });
  
  if (!user) {
    user = await prisma.user.create({
      data: {
        aadhaarHash,
        phoneHash: hashPhone('9999999999'), // Would come from UIDAI
        walletAddress: walletAddress || null,
        role: 'CITIZEN'
      }
    });
  }
  
  otpStore.delete(txnId);
  
  return generateTokens({
    id: user.id,
    aadhaarHash: user.aadhaarHash,
    walletAddress: user.walletAddress,
    role: user.role,
    district: user.district,
    state: user.state
  });
}

/**
 * Refresh access token
 */
export async function refreshToken(refreshToken: string): Promise<TokenPair> {
  const decoded = jwt.verify(refreshToken, JWT_SECRET) as any;
  
  if (decoded.type !== 'refresh') {
    throw new AppError('Invalid refresh token', 401);
  }
  
  const user = await prisma.user.findUnique({
    where: { id: decoded.sub }
  });
  
  if (!user) {
    throw new AppError('User not found', 404);
  }
  
  return generateTokens({
    id: user.id,
    aadhaarHash: user.aadhaarHash,
    walletAddress: user.walletAddress,
    role: user.role,
    district: user.district,
    state: user.state
  });
}

/**
 * Login with Web3Auth (wallet abstraction)
 */
export async function loginWithWallet(
  walletAddress: string,
  signature: string,
  message: string
): Promise<TokenPair> {
  // Verify signature
  const recoveredAddress = ethers.verifyMessage(message, signature);
  
  if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
    throw new AppError('Invalid signature', 401);
  }
  
  // Find or create user by wallet
  let user = await prisma.user.findUnique({
    where: { walletAddress: walletAddress.toLowerCase() }
  });
  
  if (!user) {
    // First time login with wallet - create user
    user = await prisma.user.create({
      data: {
        aadhaarHash: hashAadhaar(`wallet_${walletAddress}`),
        phoneHash: hashPhone(`wallet_${walletAddress}`),
        walletAddress: walletAddress.toLowerCase(),
        role: 'CITIZEN'
      }
    });
  }
  
  return generateTokens({
    id: user.id,
    aadhaarHash: user.aadhaarHash,
    walletAddress: user.walletAddress,
    role: user.role,
    district: user.district,
    state: user.state
  });
}

/**
 * Check user role
 */
export function hasRole(user: AuthUser, requiredRole: string): boolean {
  const roleHierarchy = ['CITIZEN', 'OFFICER', 'BANK_AGENT', 'ADMIN'];
  const userRoleIndex = roleHierarchy.indexOf(user.role);
  const requiredRoleIndex = roleHierarchy.indexOf(requiredRole);
  
  return userRoleIndex >= requiredRoleIndex;
}