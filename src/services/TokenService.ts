import { Connection, PublicKey, Transaction, Keypair } from '@solana/web3.js';
import { 
  getAssociatedTokenAddress, 
  createTransferInstruction, 
  getAccount, 
  getMint,
  createAssociatedTokenAccountInstruction
} from '@solana/spl-token';
import bs58 from 'bs58';
import { Buffer } from 'buffer';
import { ADMIN_PRIVATE_KEY, TOKEN_MINT_ADDRESS, ADMIN_ADDRESS } from '@/config/tokenConfig';

// Get connection to Solana devnet
const getConnection = () => {
  return new Connection('https://muddy-neat-cherry.solana-devnet.quiknode.pro/e3bc63cbc92c64f807b6a5440c6c93f3f1ecdce6/', 'confirmed');
};

// Validate and clean Solana address
const validateSolanaAddress = (address: string): string => {
  try {
    // Check if the address is a valid Solana address
    new PublicKey(address);
    return address;
  } catch (error) {
    throw new Error(`Invalid Solana address: ${address}`);
  }
};

const TokenService = {
  // Get token balance for a user
  async getTokenBalance(walletAddress: string): Promise<number> {
      try {
        console.log('Getting token balance for:', walletAddress);
        const connection = getConnection();
        
        const cleanAddress = validateSolanaAddress(walletAddress);
        const walletPublicKey = new PublicKey(cleanAddress);
        const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
        
        const tokenAccountAddress = await getAssociatedTokenAddress(
          mintPublicKey,
          walletPublicKey
        );
        console.log('Token account address:', tokenAccountAddress.toString());
        
        try {
          // Get token account
          const tokenAccount = await getAccount(connection, tokenAccountAddress);
          
          const mintInfo = await getMint(connection, mintPublicKey);
          
          const balance = Number(tokenAccount.amount) / Math.pow(10, mintInfo.decimals);
          console.log('Calculated balance:', balance);
          return balance;
        } catch (error) {
          console.log('Token account error:', error);
          return 0;
        }
      } catch (error) {
        console.error('Fatal error getting token balance:', error);
        return 0;
      }
    },
  
  // Check if a user has an associated token account
  async hasTokenAccount(walletAddress: string): Promise<boolean> {
    try {
      const cleanAddress = validateSolanaAddress(walletAddress);
      const connection = getConnection();
      const walletPublicKey = new PublicKey(cleanAddress);
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
      
      // Get the associated token account address
      const tokenAccountAddress = await getAssociatedTokenAddress(
        mintPublicKey,
        walletPublicKey
      );
      
      // Try to get the account info
      const accountInfo = await connection.getAccountInfo(tokenAccountAddress);
      
      // If account info exists, the user has a token account
      return accountInfo !== null;
    } catch (error) {
      console.error('Error checking token account:', error);
      return false;
    }
  },
  
  // Create an associated token account for a user
  async createTokenAccount(walletAddress: string): Promise<string> {
    try {
      if (!window.solana) throw new Error('No Solana wallet found');
      
      const cleanAddress = validateSolanaAddress(walletAddress);
      
      // Request wallet connection if not already connected
      await window.solana.connect();
      
      const connection = getConnection();
      const walletPublicKey = new PublicKey(cleanAddress);
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
      
      // Get the associated token account address
      const tokenAccountAddress = await getAssociatedTokenAddress(
        mintPublicKey,
        walletPublicKey
      );
      
      // Create instruction to create the associated token account
      const createAccountInstruction = createAssociatedTokenAccountInstruction(
        walletPublicKey, // payer
        tokenAccountAddress, // associated token account
        walletPublicKey, // owner
        mintPublicKey // mint
      );
      
      // Create transaction and add the instruction
      const transaction = new Transaction().add(createAccountInstruction);
      
      // Set recent blockhash and fee payer
      transaction.feePayer = walletPublicKey;
      transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      
      // Request signature from the wallet
      const signedTransaction = await window.solana.signTransaction(transaction);
      
      // Send the signed transaction
      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      
      // Wait for confirmation
      await connection.confirmTransaction(signature);
      
      return tokenAccountAddress.toString();
    } catch (error: any) {
      console.error('Error creating token account:', error);
      throw new Error(error.message || 'Failed to create token account');
    }
  },
  
  // Enter a contest or purchase an agent by transferring tokens to admin wallet
  async enterContest(fromWalletAddress: string, amount: number): Promise<string> {
    try {
      console.log('Processing payment from wallet:', fromWalletAddress);
      
      const cleanAddress = validateSolanaAddress(fromWalletAddress);
      
      // Ensure we're using the correct admin address to receive tokens
      const toWalletAddress = ADMIN_ADDRESS;
      
      // Use the existing transferTokens function to handle the token transfer
      const signature = await this.transferTokens(cleanAddress, toWalletAddress, amount);
      return signature;
    } catch (error: any) {
      console.error('Error processing payment:', error);
      throw new Error(error.message || 'Failed to process payment');
    }
  },
  
  // For sponsor to pay for contest creation
  async sponsorContest(sponsorAddress: string, amount: number): Promise<string> {
    try {
      console.log('Processing sponsor contest payment from wallet:', sponsorAddress);
      
      const cleanAddress = validateSolanaAddress(sponsorAddress);
      
      // Use specific receiver address for contest creation
      const receiverAddress = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';
      console.log('Using receiver address for contest creation:', receiverAddress);
      
      // Transfer tokens directly to the specified receiver address
      const signature = await this.transferTokens(cleanAddress, receiverAddress, amount);
      
      console.log('Contest payment successful with signature:', signature);
      return signature;
    } catch (error: any) {
      console.error('Error processing sponsor payment:', error);
      throw new Error(error.message || 'Failed to process payment for contest creation');
    }
  },
  
  // Pay for contest entry
  async payContestEntry(fromWalletAddress: string, amount: number): Promise<string> {
    try {
      console.log('Processing contest entry payment from wallet:', fromWalletAddress);
      
      const cleanAddress = validateSolanaAddress(fromWalletAddress);
      
      // Use the admin address to receive contest entry fees
      const receiverAddress = ADMIN_ADDRESS;
      
      // Transfer tokens to the admin address
      const signature = await this.transferTokens(cleanAddress, receiverAddress, amount);
      
      console.log('Contest entry payment successful with signature:', signature);
      return signature;
    } catch (error: any) {
      console.error('Error processing contest entry payment:', error);
      throw new Error(error.message || 'Failed to process payment for contest entry');
    }
  },
  
  // Transfer tokens from one user to another
  async transferTokens(
    fromWalletAddress: string, 
    toWalletAddress: string, 
    amount: number
  ): Promise<string> {
    try {
      if (!window.solana) throw new Error('No Solana wallet found');
      
      // Clean and validate addresses
      const cleanFromAddress = validateSolanaAddress(fromWalletAddress);
      const cleanToAddress = validateSolanaAddress(toWalletAddress);
      
      console.log('Token transfer: from', cleanFromAddress, 'to', cleanToAddress, 'amount', amount);
      
      // Request wallet connection if not already connected
      await window.solana.connect();
      
      const connection = getConnection();
      
      // Create PublicKey objects from string addresses
      const fromPublicKey = new PublicKey(cleanFromAddress);
      const toPublicKey = new PublicKey(cleanToAddress);
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
      
      console.log('Public keys created successfully');
      
      // Get the associated token accounts for sender and receiver
      const fromTokenAccount = await getAssociatedTokenAddress(
        mintPublicKey,
        fromPublicKey
      );
      
      const toTokenAccount = await getAssociatedTokenAddress(
        mintPublicKey,
        toPublicKey
      );
      
      // Check if receiver has a token account
      const receiverHasAccount = await this.hasTokenAccount(cleanToAddress);
      
      // Get mint info to calculate amount with proper decimals
      const mintInfo = await getMint(connection, mintPublicKey);
      const amountToSend = Math.floor(amount * Math.pow(10, mintInfo.decimals));
      
      console.log('Creating transaction...');
      
      // Create transaction
      const transaction = new Transaction();
      
      // If receiver doesn't have a token account, create one
      if (!receiverHasAccount) {
        const createAccountInstruction = createAssociatedTokenAccountInstruction(
          fromPublicKey, // payer
          toTokenAccount, // associated token account
          toPublicKey, // owner
          mintPublicKey // mint
        );
        
        transaction.add(createAccountInstruction);
      }
      
      // Create transfer instruction
      const transferInstruction = createTransferInstruction(
        fromTokenAccount,
        toTokenAccount,
        fromPublicKey,
        BigInt(amountToSend)
      );
      
      // Add transfer instruction to transaction
      transaction.add(transferInstruction);
      
      // Set recent blockhash and fee payer
      transaction.feePayer = fromPublicKey;
      transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      
      console.log('Requesting wallet signature...');
      
      // Request signature from the wallet
      const signedTransaction = await window.solana.signTransaction(transaction);
      
      console.log('Transaction signed, sending to network...');
      
      // Send the signed transaction
      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      
      console.log('Transaction sent, signature:', signature);
      
      // Wait for confirmation
      await connection.confirmTransaction(signature);
      
      console.log('Transaction confirmed!');
      
      return signature;
    } catch (error: any) {
      console.error('Error transferring tokens:', error);
      throw new Error(error.message || 'Failed to transfer tokens');
    }
  },
  
  // Transfer tokens from admin wallet to winners (for prize distribution)
  async adminTransferTokens(toWalletAddress: string, amount: number): Promise<string> {
    try {
      console.log(`Admin transferring ${amount} tokens to ${toWalletAddress}`);
      
      // Validate address
      const cleanToAddress = validateSolanaAddress(toWalletAddress);
      
      // Get connection
      const connection = getConnection();
      
      // Create admin keypair from private key
      const adminKeypair = Keypair.fromSecretKey(ADMIN_PRIVATE_KEY);
      
      // Get public keys
      const adminPublicKey = adminKeypair.publicKey;
      const toPublicKey = new PublicKey(cleanToAddress);
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
      
      // Get token accounts
      const adminTokenAccount = await getAssociatedTokenAddress(
        mintPublicKey,
        adminPublicKey
      );
      
      const toTokenAccount = await getAssociatedTokenAddress(
        mintPublicKey,
        toPublicKey
      );
      
      // Check if receiver token account exists
      let toTokenAccountExists = true;
      try {
        await getAccount(connection, toTokenAccount);
      } catch (error) {
        toTokenAccountExists = false;
        console.log("Recipient token account doesn't exist, will create it");
      }
      
      // Get mint info for decimals
      const mintInfo = await getMint(connection, mintPublicKey);
      const amountToSend = Math.floor(amount * Math.pow(10, mintInfo.decimals));
      
      // Create transaction
      const transaction = new Transaction();
      
      // If recipient doesn't have a token account, create one
      if (!toTokenAccountExists) {
        const createAccountInstruction = createAssociatedTokenAccountInstruction(
          adminPublicKey,
          toTokenAccount,
          toPublicKey,
          mintPublicKey
        );
        
        transaction.add(createAccountInstruction);
      }
      
      // Add transfer instruction
      const transferInstruction = createTransferInstruction(
        adminTokenAccount,
        toTokenAccount,
        adminPublicKey,
        BigInt(amountToSend)
      );
      
      transaction.add(transferInstruction);
      
      // Set recent blockhash and fee payer
      transaction.feePayer = adminPublicKey;
      transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      
      // Sign transaction with admin keypair
      transaction.sign(adminKeypair);
      
      // Send transaction
      const signature = await connection.sendRawTransaction(transaction.serialize());
      
      // Wait for confirmation
      await connection.confirmTransaction(signature);
      
      console.log(`Admin transfer successful, signature: ${signature}`);
      return signature;
    } catch (error: any) {
      console.error('Error in admin token transfer:', error);
      throw new Error(error.message || 'Failed to transfer tokens from admin wallet');
    }
  }
};

export default TokenService;
