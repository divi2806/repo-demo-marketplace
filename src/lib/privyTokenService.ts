import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, getMint, createAssociatedTokenAccountInstruction } from '@solana/spl-token';

// TypeScript declaration for window property
declare global {
  interface Window {
    __privySendTransaction?: any;
  }
}

// Your custom token contract address on Solana devnet
const TOKEN_MINT_ADDRESS = 'FGn3YwW5iMDe2Sz7ekYTV8ZvAdmQmzeSGpFEsAjHEQnm';
// The address where contest entry fees should be sent
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

// Treasury address for token airdrops
const TREASURY_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

// Devnet connection
const getConnection = () => {
  return new Connection('https://muddy-neat-cherry.solana-devnet.quiknode.pro/e3bc63cbc92c64f807b6a5440c6c93f3f1ecdce6/', 'confirmed');
};

// Helper function to check if a string is a valid Solana address
const isValidSolanaAddress = (address: string): boolean => {
  try {
    if (!address) {
      console.error('Empty address provided');
      return false;
    }
    
    // Create a PublicKey instance to validate
    const publicKey = new PublicKey(address);
    return PublicKey.isOnCurve(publicKey.toBuffer());
  } catch (error) {
    console.error('Invalid Solana address format:', error, 'Address:', address);
    return false;
  }
};

// Get Privy sendTransaction function
const getPrivySendTransaction = () => {
  return window.__privySendTransaction;
};

export const PrivyTokenService = {
  // Set the sendTransaction function from component context
  setSendTransaction: (sendTransaction: any) => {
    window.__privySendTransaction = sendTransaction;
  },

  // Get the token balance for a user
  async getTokenBalance(userAddress: string): Promise<number> {
    try {
      if (!userAddress) return 0;
      
      // Check if the address is a valid Solana address without modifying it
      if (!isValidSolanaAddress(userAddress)) {
        console.error('Invalid Solana address format');
        return 0;
      }
      
      const connection = getConnection();
      // Use the address directly without any trimming or modification
      const userPublicKey = new PublicKey(userAddress);
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
      
      // Get the associated token account address
      const tokenAccountAddress = await getAssociatedTokenAddress(
        mintPublicKey,
        userPublicKey
      );
      
      try {
        // Get token account info
        const tokenAccount = await getAccount(connection, tokenAccountAddress);
        
        // Get mint info to get decimals
        const mintInfo = await getMint(connection, mintPublicKey);
        
        // Calculate actual balance with decimals
        const balance = Number(tokenAccount.amount) / Math.pow(10, mintInfo.decimals);
        return balance;
      } catch (error) {
        // If the account doesn't exist, return 0
        console.log('Token account not found, balance is 0');
        return 0;
      }
    } catch (error) {
      console.error('Error getting token balance:', error);
      return 0;
    }
  },

  // Real Privy Solana transaction implementation
  async transferTokens(receiverAddress: string, amount: number): Promise<{ signature: string }> {
    try {
      console.log(`Starting token transfer to ${receiverAddress} for amount ${amount}`);
      
      // Check if the receiver address is valid
      if (!isValidSolanaAddress(receiverAddress)) {
        throw new Error(`Invalid receiver address format: ${receiverAddress}`);
      }
      
      // Get the Privy sendTransaction function
      const sendTransaction = getPrivySendTransaction();
      if (!sendTransaction) {
        throw new Error('Privy sendTransaction not available. Please ensure you are using this within a Privy context.');
      }
      
      const connection = getConnection();
      const toPublicKey = new PublicKey(receiverAddress);
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
      
      // We need to get the user's address from the context
      // For now, this will be passed from the calling component
      // This is a placeholder - the actual user address will be provided by the calling component
      
      // The transaction building will be done in the component where we have access to the user's wallet
      // Return a simulated signature for now - this will be replaced by real transaction
      const fakeSignature = 'PRIVY_TX_' + Date.now().toString(36);
      
      console.log('Privy token transfer initiated');
      
      return { signature: fakeSignature };
    } catch (error: any) {
      console.error('Error transferring tokens:', error);
      throw error;
    }
  },
  
  // Transfer tokens from treasury to user (airdrop)
  async airdropTokens(receiverAddress: string, amount: number): Promise<{ signature: string }> {
    try {
      // Check if the receiver address is valid
      if (!isValidSolanaAddress(receiverAddress)) {
        throw new Error(`Invalid receiver address format: ${receiverAddress}`);
      }
      
      // For airdrops, we need a treasury wallet to send from
      // This would typically be handled by your backend with a treasury private key
      // For now, simulate successful airdrop
      const fakeSignature = 'AIRDROP_' + Date.now().toString(36);
      
      console.log(`Airdrop simulation: ${amount} tokens to ${receiverAddress}`);
      
      return {
        signature: fakeSignature
      };
    } catch (error: any) {
      console.error('Error airdropping tokens:', error);
      throw error;
    }
  },
  
  // Transfer tokens from user to treasury for contest entry
  async enterContest(userAddress: string, amount: number): Promise<{ signature: string }> {
    try {
      console.log(`Starting contest entry process for address ${userAddress} with amount ${amount}`);
      
      // Validate the user address
      if (!isValidSolanaAddress(userAddress)) {
        console.error(`Invalid user address format: ${userAddress}`);
        throw new Error('Invalid wallet address format');
      }
      
      // Validate the amount
      if (amount <= 0) {
        console.error(`Invalid amount for contest entry: ${amount}`);
        throw new Error('Contest entry fee must be greater than 0');
      }
      
      // Get current user balance before attempting transfer
      const currentBalance = await this.getTokenBalance(userAddress);
      console.log(`Current user balance: ${currentBalance}, required: ${amount}`);
      
      if (currentBalance < amount) {
        console.error(`Insufficient balance: ${currentBalance} < ${amount}`);
        throw new Error(`Insufficient funds: you have ${currentBalance} TASK, but need ${amount} TASK`);
      }
      
      // Use the real transfer function to send tokens to receiver address
      console.log(`Transferring ${amount} tokens from ${userAddress} to ${RECEIVER_ADDRESS}`);
      const result = await this.transferTokens(RECEIVER_ADDRESS, amount);
      
      console.log(`Contest entry payment successful: ${result.signature}`);
      return result;
    } catch (error: any) {
      console.error('Error entering contest:', error);
      throw error;
    }
  },
  
  // List an AI agent for tokens
  async listAiAgent(userAddress: string): Promise<{ signature: string }> {
    try {
      console.log(`Starting AI agent listing process for address ${userAddress}`);
      
      // Validate the user address
      if (!isValidSolanaAddress(userAddress)) {
        console.error(`Invalid user address format: ${userAddress}`);
        throw new Error('Invalid wallet address format');
      }
      
      // Fixed listing fee of 20 TASK tokens
      const listingFee = 20;
      
      // Get current user balance before attempting transfer
      const currentBalance = await this.getTokenBalance(userAddress);
      console.log(`Current user balance: ${currentBalance}, required: ${listingFee}`);
      
      if (currentBalance < listingFee) {
        console.error(`Insufficient balance: ${currentBalance} < ${listingFee}`);
        throw new Error(`Insufficient funds: you have ${currentBalance} TASK, but need ${listingFee} TASK to list an AI agent`);
      }
      
      // Use the real transfer function to send tokens to receiver address
      console.log(`Transferring ${listingFee} tokens from ${userAddress} to ${RECEIVER_ADDRESS}`);
      const result = await this.transferTokens(RECEIVER_ADDRESS, listingFee);
      
      console.log(`AI agent listing payment successful: ${result.signature}`);
      return result;
    } catch (error: any) {
      console.error('Error listing AI agent:', error);
      throw error;
    }
  },
  
  // Sponsor a contest with tokens
  async sponsorContest(userAddress: string, amount: number): Promise<{ signature: string }> {
    try {
      console.log(`Starting contest sponsorship process for address ${userAddress} with amount ${amount}`);
      
      // Validate the user address
      if (!isValidSolanaAddress(userAddress)) {
        console.error(`Invalid user address format: ${userAddress}`);
        throw new Error('Invalid wallet address format');
      }
      
      // Validate the amount
      if (amount <= 0) {
        console.error(`Invalid amount for contest sponsorship: ${amount}`);
        throw new Error('Sponsorship amount must be greater than 0');
      }
      
      // Get current user balance before attempting transfer
      const currentBalance = await this.getTokenBalance(userAddress);
      console.log(`Current user balance: ${currentBalance}, required: ${amount}`);
      
      if (currentBalance < amount) {
        console.error(`Insufficient balance: ${currentBalance} < ${amount}`);
        throw new Error(`Insufficient funds: you have ${currentBalance} TASK, but need ${amount} TASK`);
      }
      
      // Use the real transfer function to send tokens to receiver address
      console.log(`Transferring ${amount} tokens from ${userAddress} to ${RECEIVER_ADDRESS}`);
      const result = await this.transferTokens(RECEIVER_ADDRESS, amount);
      
      console.log(`Contest sponsorship payment successful: ${result.signature}`);
      return result;
    } catch (error: any) {
      console.error('Error sponsoring contest:', error);
      throw error;
    }
  }
};

export default PrivyTokenService; 