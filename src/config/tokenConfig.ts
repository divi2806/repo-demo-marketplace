import { Uint8ArrayFromString } from "@/utils/helpers";

// Token mint address on Solana devnet
export const TOKEN_MINT_ADDRESS = 'FGn3YwW5iMDe2Sz7ekYTV8ZvAdmQmzeSGpFEsAjHEQnm';

// Admin wallet address
export const ADMIN_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

// Admin private key as Uint8Array
// In a real application, this would be managed by a secure backend service
// IMPORTANT: This is a demo private key for testing - never expose real private keys in frontend code
export const ADMIN_PRIVATE_KEY = Uint8ArrayFromString(
  "43,18,76,38,28,186,119,110,195,125,255,164,202,64,101,36,202,167,224,20,154,162,163,231,90,119,79,206,103,241,215,80"
); 