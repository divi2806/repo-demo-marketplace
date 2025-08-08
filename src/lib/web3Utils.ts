import { Connection, PublicKey, Transaction, sendAndConfirmTransaction, Keypair } from '@solana/web3.js';
export const shortenAddress = (address: string, chars = 4): string => {
  if (!address) return '';
  return `${address.substring(0, chars)}...${address.substring(address.length - chars)}`;
};

export const formatTokenAmount = (amount: number): string => {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
};

export const formatTimeSaved = (hours: number): string => {
  return hours.toFixed(2);
};

export const calculateInsightValue = (tokens: number): number => {
  // New conversion rate: Tokens are converted to a value between $0.1 and $5
  // Using a logarithmic scale to ensure higher token counts don't exceed $5
  if (tokens <= 0) return 0;
  
  // Calculate a value between 0.1 and 5 based on tokens
  const value = Math.min(0.1 + Math.log10(tokens) * 1.5, 5);
  
  // Round to 2 decimal places
  return Math.round(value * 100) / 100;
};

export const calculateLevel = (xp: number): number => {
  // Simple level calculation: Each level requires progressively more XP
  return Math.floor(Math.sqrt(xp / 100)) + 1;
};

export const calculateLevelProgress = (xp: number): number => {
  // Calculate progress to the next level (0-100%)
  const currentLevel = calculateLevel(xp);
  const currentLevelMinXP = Math.pow(currentLevel - 1, 2) * 100;
  const nextLevelMinXP = Math.pow(currentLevel, 2) * 100;
  return ((xp - currentLevelMinXP) / (nextLevelMinXP - currentLevelMinXP)) * 100;
};

export const getRandomToken = (length = 8): string => {
  return Math.random().toString(36).substring(2, 2 + length).toUpperCase();
};

export const getUserStage = (level: number): "Spark" | "Glow" | "Blaze" | "Nova" | "Orbit" => {
  if (level <= 3) return "Spark";
  if (level <= 7) return "Glow";
  if (level <= 12) return "Blaze";
  if (level <= 18) return "Nova";
  return "Orbit";
};

export const getRandomAvatarUrl = (address: string): string => {
  // Use the first 10 characters of the address as a seed for deterministic results
  const seed = address.toLowerCase().slice(0, 10);
  
  // Add customization options
  const options = [
    'mouth=smile,surprised,tongue',
    'eyes=happy,surprised,wink',
    'top=shortHair,longHair',
    'accessories=prescription01,prescription02,round',
    'facialHair=beardMajestic,beardLight',
    'clothesColor=blue,red,black,green'
  ].join('&');
  
  // Updated URL format to match DiceBear's API v6.x with options
  return `https://api.dicebear.com/6.x/avataaars/svg?seed=${seed}&${options}`;
};


export const getStageColor = (stage: string): string => {
  switch (stage) {
    case "Spark": return "text-blue-400";
    case "Glow": return "text-green-400";
    case "Blaze": return "text-orange-400";
    case "Nova": return "text-purple-400";
    case "Orbit": return "text-yellow-400";
    default: return "text-gray-400";
  }
};

export const getStageEmoji = (stage: string): string => {
  switch (stage) {
    case "Spark": return "✨";
    case "Glow": return "🌟";
    case "Blaze": return "🔥";
    case "Nova": return "💫";
    case "Orbit": return "🌌";
    default: return "⭐";
  }
};

// Helper function to validate Solana addresses
export const isValidSolanaAddress = (address: string): boolean => {
  try {
    const publicKey = new PublicKey(address);
    return PublicKey.isOnCurve(publicKey.toBuffer());
  } catch (error) {
    return false;
  }
};

// Generate a random Solana-style address (base58 format)
export const generateRandomSolanaAddress = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789';
  let result = '';
  
  // Solana addresses are typically 32-44 characters long
  const length = 44;
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return result;
};
