import { useSolanaWallets } from '@privy-io/react-auth/solana';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction, SystemProgram } from '@solana/web3.js';
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, getMint, createAssociatedTokenAccountInstruction } from '@solana/spl-token';
import { useEffect } from 'react';
import PrivyTokenService from '@/lib/privyTokenService';

// Configuration
const TOKEN_MINT_ADDRESS = 'FGn3YwW5iMDe2Sz7ekYTV8ZvAdmQmzeSGpFEsAjHEQnm';
const FEE_PAYER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';
const BACKEND_URL = 'https://taskfi-backend-333055764507.asia-south2.run.app';

const getConnection = () => {
  return new Connection('https://muddy-neat-cherry.solana-devnet.quiknode.pro/e3bc63cbc92c64f807b6a5440c6c93f3f1ecdce6/', 'confirmed');
};

export const usePrivyTransactions = () => {
  const { wallets } = useSolanaWallets();
  
  const embeddedWallet = wallets.find(wallet => wallet.walletClientType === 'privy');

  useEffect(() => {
    if (embeddedWallet) {
      // Create a wrapped sendTransaction function that PrivyTokenService can use
      const wrappedSendTransaction = async (transaction: any, options: any) => {
        return await embeddedWallet.sendTransaction(transaction, options?.connection || getConnection());
      };
      PrivyTokenService.setSendTransaction(wrappedSendTransaction);
    }
  }, [embeddedWallet]);

  // Prepare sponsored transaction according to Privy docs
  const prepareSponsoredTransaction = async (instructions: any[], userAddress: string): Promise<{ signature: string }> => {
    try {
      if (!embeddedWallet) {
        throw new Error('No embedded wallet found');
      }

      console.log('🎯 Preparing sponsored transaction with backend API');
      console.log('Fee payer:', FEE_PAYER_ADDRESS);
      console.log('User:', userAddress);

      const connection = getConnection();
      const { blockhash } = await connection.getLatestBlockhash();

      // Create the transaction message with fee payer set to the admin wallet
      const message = new TransactionMessage({
        payerKey: new PublicKey(FEE_PAYER_ADDRESS),
        recentBlockhash: blockhash,
        instructions
      }).compileToV0Message();

      // Create versioned transaction
      const transaction = new VersionedTransaction(message);

      // Serialize message for signing
      const serializedMessage = Buffer.from(transaction.message.serialize()).toString('base64');

      // Get provider and sign with user's wallet
      const provider = await embeddedWallet.getProvider();
      const { signature: serializedUserSignature } = await provider.request({
        method: 'signMessage',
        params: {
          message: serializedMessage
        }
      });

      // Add user signature to transaction
      const userSignature = Buffer.from(serializedUserSignature, 'base64');
      transaction.addSignature(new PublicKey(embeddedWallet.address), userSignature);

      // Serialize the transaction to send to backend
      const serializedTransaction = Buffer.from(transaction.serialize()).toString('base64');

      console.log('📤 Sending transaction to backend for fee payer signature and broadcasting...');

      // Send to backend for fee payer signature and broadcasting
      const response = await fetch(`${BACKEND_URL}/api/sponsor-transaction`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          transaction: serializedTransaction,
          userAddress: embeddedWallet.address
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Backend request failed');
      }

      const result = await response.json();
      console.log('✅ Sponsored transaction successful:', result.transactionHash);

      return { signature: result.transactionHash };
    } catch (error) {
      console.error('❌ Error in sponsored transaction:', error);
      throw error;
    }
  };

  // Real token transfer using Privy with backend gas sponsoring
  const transferTokens = async (receiverAddress: string, amount: number): Promise<{ signature: string }> => {
    try {
      if (!embeddedWallet) {
        throw new Error('No embedded wallet found');
      }

      console.log(`🔄 Starting sponsored token transfer: ${amount} tokens to ${receiverAddress}`);

      const connection = getConnection();
      const fromPublicKey = new PublicKey(embeddedWallet.address);
      const toPublicKey = new PublicKey(receiverAddress);
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);
      const feePayerPublicKey = new PublicKey(FEE_PAYER_ADDRESS);

      // Get associated token accounts
      const fromTokenAccount = await getAssociatedTokenAddress(mintPublicKey, fromPublicKey);
      const toTokenAccount = await getAssociatedTokenAddress(mintPublicKey, toPublicKey);

      // Check if recipient has token account, create if not
      let instructions = [];
      try {
        await getAccount(connection, toTokenAccount);
      } catch (error) {
        console.log('📝 Creating associated token account for recipient');
        instructions.push(
          createAssociatedTokenAccountInstruction(
            feePayerPublicKey, // Fee payer pays for account creation
            toTokenAccount,
            toPublicKey,
            mintPublicKey
          )
        );
      }

      // Get mint info for decimals
      const mintInfo = await getMint(connection, mintPublicKey);
      const tokenAmount = amount * Math.pow(10, mintInfo.decimals);

      // Add transfer instruction
      instructions.push(
        createTransferInstruction(
          fromTokenAccount,
          toTokenAccount,
          fromPublicKey,
          tokenAmount
        )
      );

      // Try sponsored transaction first
      try {
        const result = await prepareSponsoredTransaction(instructions, embeddedWallet.address);
        console.log('🎉 Sponsored transaction successful:', result.signature);
        return result;
      } catch (sponsorError) {
        console.warn('⚠️ Sponsored transaction failed, falling back to user-paid transaction:', sponsorError);
        
        // Fallback to user-paid transaction using wallet.sendTransaction directly
        const { blockhash } = await connection.getLatestBlockhash();
        const transaction = new VersionedTransaction(
          new TransactionMessage({
            payerKey: fromPublicKey,
            recentBlockhash: blockhash,
            instructions
          }).compileToV0Message()
        );

        console.log('🔄 Sending fallback transaction with embedded wallet...');
        // Use the wallet's sendTransaction method directly according to Privy docs
        const signature = await embeddedWallet.sendTransaction(transaction, connection);

        console.log('✅ Fallback transaction successful:', signature);
        return { signature };
      }

    } catch (error: any) {
      console.error('❌ Error in token transfer:', error);
      
      if (error.message?.includes('Attempt to debit an account but found no record of a prior credit')) {
        throw new Error('Insufficient SOL balance for transaction fees. Please fund your wallet with SOL.');
      } else if (error.message?.includes('insufficient funds')) {
        throw new Error('Insufficient funds for this transaction.');
      }
      
      throw error;
    }
  };

  // Helper function to request SOL airdrop on devnet
  const requestSolAirdrop = async (): Promise<boolean> => {
    try {
      if (!embeddedWallet) {
        throw new Error('No embedded wallet found');
      }

      console.log('💧 Requesting SOL airdrop for gas fees...');
      const connection = getConnection();
      const publicKey = new PublicKey(embeddedWallet.address);
      
      const airdropAmount = 0.1 * 1e9;
      const signature = await connection.requestAirdrop(publicKey, airdropAmount);
      
      await connection.confirmTransaction(signature);
      
      console.log('✅ SOL airdrop successful:', signature);
      return true;
    } catch (error) {
      console.error('❌ SOL airdrop failed:', error);
      return false;
    }
  };

  // Purchase agent
  const purchaseAgent = async (receiverAddress: string, amount: number): Promise<{ signature: string }> => {
    return transferTokens(receiverAddress, amount);
  };

  // Enter contest
  const enterContest = async (receiverAddress: string, amount: number): Promise<{ signature: string }> => {
    return transferTokens(receiverAddress, amount);
  };

  // List AI agent
  const listAiAgent = async (receiverAddress: string, amount: number): Promise<{ signature: string }> => {
    return transferTokens(receiverAddress, amount);
  };

  // Sponsor contest
  const sponsorContest = async (receiverAddress: string, amount: number): Promise<{ signature: string }> => {
    return transferTokens(receiverAddress, amount);
  };

  // Transfer SOL for buying Task tokens
  const transferSol = async (receiverAddress: string, amount: number): Promise<{ signature: string }> => {
    try {
      if (!embeddedWallet) {
        throw new Error('No embedded wallet found');
      }

      console.log(`🔄 Starting SOL transfer: ${amount} SOL to ${receiverAddress}`);

      const connection = getConnection();
      const fromPublicKey = new PublicKey(embeddedWallet.address);
      const toPublicKey = new PublicKey(receiverAddress);

      // Create SOL transfer instruction
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: fromPublicKey,
        toPubkey: toPublicKey,
        lamports: Math.floor(amount * 1e9) // Convert SOL to lamports
      });

      // Get recent blockhash
      const { blockhash } = await connection.getLatestBlockhash();

      // Create transaction
      const transaction = new VersionedTransaction(
        new TransactionMessage({
          payerKey: fromPublicKey,
          recentBlockhash: blockhash,
          instructions: [transferInstruction]
        }).compileToV0Message()
      );

      console.log('🔄 Sending SOL transaction with embedded wallet...');
      // Use the wallet's sendTransaction method directly
      const signature = await embeddedWallet.sendTransaction(transaction, connection);

      console.log('✅ SOL transfer successful:', signature);
      return { signature };
    } catch (error: any) {
      console.error('❌ Error in SOL transfer:', error);
      
      if (error.message?.includes('insufficient funds')) {
        throw new Error('Insufficient SOL balance for this transaction.');
      }
      
      throw error;
    }
  };

  return {
    transferTokens,
    transferSol,
    purchaseAgent,
    enterContest,
    listAiAgent,
    sponsorContest,
    embeddedWallet,
    isReady: !!embeddedWallet,
    requestSolAirdrop,
    prepareSponsoredTransaction
  };
};

export default usePrivyTransactions; 