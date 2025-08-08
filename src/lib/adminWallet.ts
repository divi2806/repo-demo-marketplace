import { Keypair } from '@solana/web3.js';
import * as bs58 from 'bs58';

// This is a placeholder for the admin wallet
// In a real production environment, this would be securely stored and accessed
// For example, using environment variables or a secure key management service

// Get the admin private key from environment variables
const adminPrivateKey = import.meta.env.VITE_ADMIN_PRIVATE_KEY || '';

// Create the admin wallet keypair
let adminWallet: Keypair;

try {
  if (adminPrivateKey) {
    // Convert the base58 encoded private key to a Uint8Array
    const secretKey = bs58.decode(adminPrivateKey);
    adminWallet = Keypair.fromSecretKey(secretKey);
  } else {
    // For development/testing only - generate a new keypair if no private key is provided
    // WARNING: This should never be used in production as it will generate a new wallet on each restart
    console.warn('⚠️ No admin private key provided, generating a temporary keypair for development');
    adminWallet = Keypair.generate();
  }
} catch (error) {
  console.error('Error creating admin wallet:', error);
  // Fallback to a generated keypair
  adminWallet = Keypair.generate();
}

export { adminWallet }; 