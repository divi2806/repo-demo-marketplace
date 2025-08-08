import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { Connection, PublicKey, clusterApiUrl, Keypair, Transaction, SystemProgram } from '@solana/web3.js';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { WalletProvider, ConnectionProvider, useWallet } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { toast } from 'sonner';
import { getUserStage, getStageEmoji, getRandomToken, calculateInsightValue } from '../lib/web3Utils';
import { saveUser, getUser, updateUserXP, saveUserActivity, saveUserTransaction } from '@/services/firebase';
import LevelUpDialog from '@/components/notifications/LevelUpDialog';
import TokenService from '../lib/tokenContract';
import { User } from '@/types';
import { Buffer } from 'buffer';
import bs58 from 'bs58';
import { createAssociatedTokenAccountInstruction, getAssociatedTokenAddress, createTransferInstruction, getMint } from '@solana/spl-token';
// Import the styles for the wallet adapter instead of using require
import '@solana/wallet-adapter-react-ui/styles.css';
import RoleSelectionModal from "@/components/modals/RoleSelectionModal";
import AirdropDialog from '@/components/notifications/AirdropDialog';

// Define the Solana devnet cluster
const SOLANA_NETWORK = 'devnet';
const SOLANA_ENDPOINT = clusterApiUrl(SOLANA_NETWORK);

// Your custom token contract address
const TOKEN_MINT_ADDRESS = 'FGn3YwW5iMDe2Sz7ekYTV8ZvAdmQmzeSGpFEsAjHEQnm';

// Admin private key for airdrop (in production this should be handled securely)
// Using the provided array format directly
const ADMIN_PRIVATE_KEY = new Uint8Array([44,139,195,225,55,15,97,207,207,208,122,120,214,3,141,66,39,159,82,244,149,7,204,222,54,195,128,160,113,107,12,135,203,119,130,91,54,11,112,1,27,8,178,248,49,115,104,243,145,131,74,190,0,47,90,234,196,44,106,137,231,130,89,61]);

interface Web3ContextType {
  isConnected: boolean;
  connecting: boolean;
  address: string | null;
  user: User | null;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  refreshUser: () => Promise<void>;
  updateUsername: (username: string) => void;
  addUserXP: (amount: number) => Promise<void>;
  tokenBalance: string;
  fetchTokenBalance: () => Promise<void>;
  signatureVerified: boolean;
  verifyingSignature: boolean;
  verifySignature: () => Promise<boolean>;
  airdropInProgress: boolean;
  selectUserRole: (role: "member" | "sponsor") => Promise<void>;
  airdropTokens: () => Promise<boolean>;
  updateRole: (role: 'member' | 'sponsor') => Promise<boolean>;
  checkDailyLogin: (currentUser: User) => Promise<User>;
}

const Web3Context = createContext<Web3ContextType>({
  isConnected: false,
  connecting: false,
  address: null,
  user: null,
  connectWallet: async () => {},
  disconnectWallet: () => {},
  refreshUser: async () => {},
  updateUsername: () => {},
  addUserXP: async () => {},
  tokenBalance: "0",
  fetchTokenBalance: async () => {},
  signatureVerified: false,
  verifyingSignature: false,
  verifySignature: async () => false,
  airdropInProgress: false,
  selectUserRole: async () => {},
  airdropTokens: async () => false,
  updateRole: async () => false,
  checkDailyLogin: async (user: User) => user
});

export const useWeb3 = () => useContext(Web3Context);

// Web3Provider component that provides the wallet adapter context - renamed for clarity
export const Web3ProviderWrapper = ({ children }: { children: ReactNode }) => {
  // Set up the wallet adapters
  const wallets = [
    new PhantomWalletAdapter(),
    new SolflareWalletAdapter(),
  ];

  return (
    <ConnectionProvider endpoint={SOLANA_ENDPOINT}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <Web3ProviderImplementation>
            {children}
          </Web3ProviderImplementation>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
};

// Renamed the original Web3Provider to Web3ProviderImplementation for clarity
const Web3ProviderImplementation = ({ children }: { children: ReactNode }) => {
  const { publicKey, connected, connecting, disconnect, connect, wallet, signMessage, signTransaction } = useWallet();
  const [user, setUser] = useState<User | null>(null);
  const [dailyLoginChecked, setDailyLoginChecked] = useState<boolean>(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [newLevel, setNewLevel] = useState(1);
  const [tokenBalance, setTokenBalance] = useState<string>("0");
  const [signatureVerified, setSignatureVerified] = useState<boolean>(false);
  const [verifyingSignature, setVerifyingSignature] = useState<boolean>(false);
  const [airdropInProgress, setAirdropInProgress] = useState<boolean>(false);
  const [showRoleSelection, setShowRoleSelection] = useState<boolean>(false);
  const [roleSelectionRequired, setRoleSelectionRequired] = useState<boolean>(false);
  const [showLevelDialog, setShowLevelDialog] = useState(false);
  const [showAirdropDialog, setShowAirdropDialog] = useState(false);
  const [airdropAmount, setAirdropAmount] = useState(0);
  const [airdropTxSignature, setAirdropTxSignature] = useState("");

  // Function to fetch the token balance
  const fetchTokenBalance = async (): Promise<void> => {
    if (!publicKey || !connected) return;
    
    try {
      const balance = await TokenService.getTokenBalance(publicKey.toString());
      
      // Format to 2 decimal places
      const formattedBalance = balance.toFixed(2);
      
      setTokenBalance(formattedBalance);
    } catch (error) {
      console.error("Error fetching token balance:", error);
    }
  };

  // Function to generate a unique avatar URL based on wallet address
  const generateAvatarUrl = (address: string): string => {
    // Generate a unique seed based on the user's address to ensure consistency
    const seed = address.slice(0, 8); // Use part of the address as seed
    return `https://api.dicebear.com/6.x/avataaars/svg?seed=${seed}`;
  };

  // Function to verify wallet signature
  const verifySignature = async (): Promise<boolean> => {
    if (!publicKey || !connected || !user) {
      toast.error("Wallet not connected");
      return false;
    }

    try {
      setVerifyingSignature(true);
      
      // Skip verification if user is already verified
      if (user.signatureVerified) {
        console.log("User already verified, skipping signature verification");
        setSignatureVerified(true);
        
        // Simply check and report airdrop eligibility status
        if (!user.hasReceivedAirdrop && user.role === 'member') {
          console.log("User already verified and eligible for airdrop");
          return true;
        } else {
          console.log("User already verified but not eligible for airdrop");
          if (user.hasReceivedAirdrop) {
            console.log("User already received airdrop");
          }
          if (user.role !== 'member') {
            console.log("User is not a member");
          }
          await fetchTokenBalance();
          return true;
        }
      }

      console.log("Requesting wallet signature for verification...");
      toast.info("Please sign the message to verify your wallet ownership");
      
      // Message to sign
      const message = `Verify wallet ownership for LokaChaKra: ${user.id}`;
      const encodedMessage = new TextEncoder().encode(message);
      
      try {
        // Request signature
        const signatureBytes = await signMessage(encodedMessage);
        
        // Verify signature on backend (or locally)
        const signatureBase64 = Buffer.from(signatureBytes).toString('base64');
        const verified = true; // In a real app, verify this signature

        if (verified) {
          console.log("Signature verified successfully");
          setSignatureVerified(true);
          
          // Update user's verification status in database
          const updatedUser = {
            ...user,
            signatureVerified: true
          };
          
          await saveUser(updatedUser);
          setUser(updatedUser);
          
          toast.success("Wallet verified successfully");
          
          // Save activity
          await saveUserActivity({
            id: `act-verify-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: user.id,
            type: "account",
            title: "Wallet Signature Verified",
            description: "Successfully verified wallet ownership",
            date: new Date().toISOString(),
            tokensEarned: 0,
            details: {
              walletAddress: user.address
            }
          });
          
          // Check for airdrop eligibility and report status
          if (!user.hasReceivedAirdrop && user.role === 'member') {
            console.log("User eligible for airdrop, proceeding");
            return true; // Return true to let the caller decide to airdrop
          } else {
            // User is either a sponsor or already got airdrop
            if (user.hasReceivedAirdrop) {
              console.log("User already received airdrop, skipping");
            } else if (user.role !== 'member') {
              console.log("User is not a member, not eligible for airdrop");
            }
            
            // Just fetch the balance
            await fetchTokenBalance();
            return true;
          }
        } else {
          console.log("Signature verification failed");
          toast.error("Failed to verify signature");
          setSignatureVerified(false);
          return false;
        }
      } catch (err) {
        console.error("User rejected signing:", err);
        toast.error("Signature request was rejected");
        setSignatureVerified(false);
        return false;
      }
    } catch (error) {
      console.error("Error verifying signature:", error);
      toast.error("Failed to verify signature. Please try again.");
      return false;
    } finally {
      setVerifyingSignature(false);
    }
  };

  // Function to airdrop tokens to the user
  const airdropTokens = async (): Promise<boolean> => {
    console.log("Starting airdrop process with user:", user);
    
    if (!publicKey || !connected) {
      console.error("Wallet not connected for airdrop");
      toast.error("Wallet not connected");
      return false;
    }
    
    if (!user) {
      console.error("User data missing for airdrop");
      toast.error("User data missing. Please reconnect your wallet.");
      return false;
    }

    // Check if user has already received airdrop
    if (user.hasReceivedAirdrop) {
      console.log("Airdrop already received according to user data, skipping");
      toast.info("You've already received your TASK token airdrop!");
      return false;
    }
    
    // Ensure user role is member
    if (user.role !== 'member') {
      console.log(`User role is ${user.role}, not member, skipping airdrop`);
      toast.info("Only members are eligible for the welcome airdrop.");
      return false;
    }
    
    console.log("User eligible for airdrop, role:", user.role, "hasReceivedAirdrop:", user.hasReceivedAirdrop);

    try {
      // Set airdropping state to prevent duplicate calls
      if (airdropInProgress) {
        console.log("Airdrop already in progress, skipping duplicate call");
        return false;
      }
      
      setAirdropInProgress(true);
      toast.info("Preparing to airdrop 200 TASK tokens...");

      const connection = new Connection(SOLANA_ENDPOINT, 'confirmed');
      const userPublicKey = publicKey;
      const mintPublicKey = new PublicKey(TOKEN_MINT_ADDRESS);

      // Create admin keypair from the provided private key (Uint8Array)
      const adminKeypair = Keypair.fromSecretKey(ADMIN_PRIVATE_KEY);
      
      console.log("Admin public key:", adminKeypair.publicKey.toString());
      
      // Get the associated token accounts for admin and user
      const adminTokenAccount = await getAssociatedTokenAddress(
        mintPublicKey,
        adminKeypair.publicKey
      );
      
      // Check if admin token account exists and has sufficient balance
      try {
        const adminTokenInfo = await connection.getTokenAccountBalance(adminTokenAccount);
        console.log("Admin token balance:", adminTokenInfo.value.uiAmount);
        
        if (!adminTokenInfo.value.uiAmount || adminTokenInfo.value.uiAmount < 200) {
          console.error("Admin account has insufficient token balance");
          throw new Error("Admin account has insufficient token balance");
        }
      } catch (err) {
        console.error("Error checking admin token account:", err);
        toast.error("Admin token account issue. Please contact support.");
        setAirdropInProgress(false);
        return false;
      }
      
      const userTokenAccount = await getAssociatedTokenAddress(
        mintPublicKey,
        userPublicKey
      );
      
      // Check if user's token account exists
      let userTokenAccountExists = false;
      try {
        const accountInfo = await connection.getAccountInfo(userTokenAccount);
        userTokenAccountExists = accountInfo !== null;
        console.log("User token account exists:", userTokenAccountExists);
      } catch (err) {
        console.log("User token account does not exist yet");
        userTokenAccountExists = false;
      }
      
      // Create transaction
      const transaction = new Transaction();
      
      // If user token account doesn't exist, add instruction to create it
      if (!userTokenAccountExists) {
        console.log("Creating user token account...");
        const createUserAccountInstruction = createAssociatedTokenAccountInstruction(
          adminKeypair.publicKey, // payer
          userTokenAccount, // associated token account address
          userPublicKey, // owner
          mintPublicKey // token mint
        );
        transaction.add(createUserAccountInstruction);
      }
      
      // Get mint info to calculate amount with proper decimals
      const mintInfo = await getMint(connection, mintPublicKey);
      const amount = 200 * Math.pow(10, mintInfo.decimals);
      
      // Create transfer instruction
      const transferInstruction = createTransferInstruction(
        adminTokenAccount,
        userTokenAccount,
        adminKeypair.publicKey,
        BigInt(amount)
      );
      
      // Add the transfer instruction
      transaction.add(transferInstruction);
      
      // Set recent blockhash and fee payer
      transaction.feePayer = adminKeypair.publicKey;
      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      
      // Sign the transaction with admin keypair
      transaction.sign(adminKeypair);
      
      console.log("Sending airdrop transaction...");
      // Send the signed transaction
      const signature = await connection.sendRawTransaction(transaction.serialize());
      
      console.log("Waiting for transaction confirmation...");
      // Wait for confirmation
      await connection.confirmTransaction(signature);
      
      console.log("Airdrop transaction confirmed:", signature);
      
      // Update user record with airdrop status
      const updatedUser = {
        ...user,
        hasReceivedAirdrop: true,
        tokens: 200, // Update initial token balance
        tokensEarned: 200, // Update initial tokens earned
        airdropTxSignature: signature // Save the transaction hash
      };
      
      console.log("Updating user record with airdrop status...");
      await saveUser(updatedUser);
      setUser(updatedUser);
      
      console.log("Saving airdrop activity...");
      // Save airdrop activity
      await saveUserActivity({
        id: `act-airdrop-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        userId: user.id,
        type: "agent", // Using agent type as this is a special platform event
        title: "Welcome Airdrop Received",
        description: "Received 200 $LOKA tokens as a welcome gift",
        date: new Date().toISOString(),
        tokensEarned: 200,
        details: {
          transactionHash: signature
        }
      });
      
      console.log("Saving airdrop transaction...");
      // Save airdrop transaction
      await saveUserTransaction({
        id: `tx-airdrop-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        userId: user.id,
        type: "earning",
        amount: 200,
        date: new Date().toISOString(),
        description: "Welcome Airdrop",
        source: "Platform Reward"
      });
      
      // Refresh token balance to show updated amount
      await fetchTokenBalance();
      
      // Set airdrop amount and tx hash for the dialog
      setAirdropAmount(200);
      setAirdropTxSignature(signature);
      
      // Show the airdrop dialog
      setShowAirdropDialog(true);
      
      console.log("Airdrop process completed successfully!");
      toast.success("Welcome airdrop of 200 TASK tokens received!");
      
      return true;
    } catch (error) {
      console.error("Error during token airdrop:", error);
      toast.error(`Failed to airdrop tokens: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return false;
    } finally {
      setAirdropInProgress(false);
    }
  };

  const checkDailyLogin = async (currentUser: User): Promise<User> => {
    if (!currentUser) return currentUser;
    
    const today = new Date().toISOString().split('T')[0];
    const lastLogin = currentUser.lastLogin;
    
    // Initialize streak if not present
    if (!currentUser.loginStreak) {
      currentUser.loginStreak = 0;
    }
    
    if (lastLogin !== today) {
      // Check if streak should continue or reset
      let streak = currentUser.loginStreak || 0;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      // If last login was yesterday, increment streak
      if (lastLogin === yesterdayStr) {
        streak += 1;
      } 
      // If last login was more than a day ago, reset streak
      else {
        streak = 1;
      }
      
      // Update user with new login date and streak
      const updatedUser = {
        ...currentUser,
        lastLogin: today,
        loginStreak: streak
      };
      
      // Only save if we have a user ID
      if (updatedUser.id) {
        await saveUser(updatedUser);
        
        // Save login activity
        await saveUserActivity({
          id: `act-login-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: updatedUser.id,
          type: 'account', // Using the newly added account activity type
          title: 'Daily Login',
          description: `Logged in for day ${streak} of your streak`,
          date: new Date().toISOString(),
          tokensEarned: 0,
          details: {
            loginStreak: streak,
            loginDate: today
          }
        });
        
        // Reward tokens for login streak milestones
        if (streak > 0 && streak % 7 === 0) {
          // Weekly streak reward
          const rewardAmount = 20;
          
          // Update tokens in user object
          updatedUser.tokens = (updatedUser.tokens || 0) + rewardAmount;
          updatedUser.tokensEarned = (updatedUser.tokensEarned || 0) + rewardAmount;
          
          // Save updated user with tokens
          await saveUser(updatedUser);
          
          // Save transaction for streak reward
          await saveUserTransaction({
            id: `tx-streak-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: updatedUser.id,
            type: 'earning',
            amount: rewardAmount,
            date: new Date().toISOString(),
            description: `${streak}-Day Login Streak Reward`,
            source: 'Login Streak'
          });
          
          // Show toast notification
          toast.success(`${streak}-Day Streak Bonus!`, {
            description: `You earned ${rewardAmount} $LOKA tokens for maintaining your login streak.`
          });
        }
        
        return updatedUser;
      }
    }
    
    return currentUser;
  };

  // Check connection when wallet status changes
  useEffect(() => {
    if (connected && publicKey) {
      handleWalletConnected(publicKey.toString());
    } else {
      setUser(null);
      setTokenBalance("0");
      setSignatureVerified(false);
    }
  }, [connected, publicKey]);

  const handleWalletConnected = async (address: string) => {
    try {
      console.log("Handling wallet connection for address:", address);
      
      // Check if user exists in our database
      let fbUser = await getUser(address);
      
      if (!fbUser) {
        console.log("New user connected - role selection required");
        // First time user - create profile
        const insightValue = calculateInsightValue(0);
        
        const newUser: User = {
          id: address,
          address: address,
          xp: 0,
          level: 1,
          stage: "Spark",
          loginStreak: 0,
          tokensEarned: 0,
          tokens: 0,
          timeSaved: 0,
          tasksCompleted: 0,
          insightValue: insightValue,
          leetcodeVerified: false,
          signatureVerified: false,
          hasReceivedAirdrop: false,
          avatarUrl: generateAvatarUrl(address),
          role: undefined // Role will be set through selection
        };
        
        console.log("Creating new user profile:", newUser);
        await saveUser(newUser);
        fbUser = newUser;
        
        // Show role selection modal for new users
        setShowRoleSelection(true);
        setRoleSelectionRequired(true); // Mark as required for new users
      } else if (!fbUser.role) {
        console.log("Existing user without role connected - role selection required");
        // Ensure hasReceivedAirdrop is properly initialized
        if (fbUser.hasReceivedAirdrop === undefined) {
          fbUser.hasReceivedAirdrop = false;
          await saveUser(fbUser);
        }
        
        // Existing user but hasn't selected a role yet
        setShowRoleSelection(true);
        setRoleSelectionRequired(true); // Mark as required for existing users without a role
      } else {
        console.log(`User connected with role: ${fbUser.role}, hasReceivedAirdrop: ${fbUser.hasReceivedAirdrop}`);
        
        // Ensure hasReceivedAirdrop is properly initialized
        if (fbUser.hasReceivedAirdrop === undefined) {
          fbUser.hasReceivedAirdrop = false;
          await saveUser(fbUser);
        }
      }
      
      // Set the current user
      setUser(fbUser);
      
      // Store authentication data in localStorage for other components to use
      localStorage.setItem('walletAuth', JSON.stringify({
        userId: fbUser.id,
        address: fbUser.address,
        isAuthenticated: true
      }));
      
      // Set verification status based on user data
      setSignatureVerified(fbUser.signatureVerified || false);
      
      // Check for daily login bonus (once per session)
      if (!dailyLoginChecked) {
        const updatedUser = await checkDailyLogin(fbUser);
        setUser(updatedUser); // Make sure user state is updated with login streak data
        setDailyLoginChecked(true);
      }
      
      if (fbUser.signatureVerified) {
        toast.success('Wallet connected!');
      } else {
        toast.success('Wallet connected! Please verify signature to continue.');
      }
    } catch (error) {
      console.error("Error handling wallet connection:", error);
      toast.error("Error connecting wallet. Please try again.");
    }
  };

  const connectWallet = async () => {
    try {
      if (!wallet) {
        toast.error('Please select a wallet first');
        return;
      }
      
      await connect();
    } catch (error: any) {
      console.error('Error connecting wallet:', error);
      toast.error('Failed to connect wallet', {
        description: error.message || 'Please try again or use a different wallet'
      });
    }
  };
  
  const disconnectWallet = () => {
    disconnect();
    setUser(null);
    setTokenBalance("0");
    setSignatureVerified(false);
    
    // Remove authentication data from localStorage
    localStorage.removeItem('walletAuth');
    
    toast.info('Wallet disconnected');
  };
  
  const updateUsername = async (username: string) => {
    if (!publicKey || !user) return;
    
    const updatedUser: User = {
      ...user,
      username
    };
    
    // Update user in Firebase
    const success = await saveUser(updatedUser);
    
    if (success) {
      setUser(updatedUser);
      toast.success('Username updated successfully!');
    } else {
      toast.error('Failed to update username');
    }
  };

  const addUserXP = async (amount: number) => {
    if (!user?.id) return;
    
    try {
      const result = await updateUserXP(user.id, amount);
      
      if (result.success) {
        // Update local user state with new XP and level
        const updatedUser: User = {
          ...user,
          xp: result.newXP,
          level: result.newLevel,
          stage: getUserStage(result.newLevel) as User['stage']
        };
        
        setUser(updatedUser);
        
        // Show toast notification for XP gain
        toast.success(`+${amount} XP earned!`);
        
        // Check for level up
        if (result.oldLevel !== result.newLevel) {
          // Save level up activity
          await saveUserActivity({
            id: `act-levelup-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: user.id,
            type: "course", // Using "course" type since it's the closest match
            title: `Reached Level ${result.newLevel}`,
            description: `Leveled up from ${result.oldLevel} to ${result.newLevel}`,
            date: new Date().toISOString(),
            tokensEarned: result.newLevel * 5, // Give tokens based on new level
            details: {
              oldLevel: result.oldLevel,
              newLevel: result.newLevel,
              xpEarned: amount
            }
          });
          
          // Save level up reward transaction
          await saveUserTransaction({
            id: `tx-levelup-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: user.id,
            type: "earning",
            amount: result.newLevel * 5,
            date: new Date().toISOString(),
            description: `Level ${result.newLevel} Reward`,
            source: "Level Up"
          });
          
          setNewLevel(result.newLevel);
          setShowLevelUp(true);
        } else {
          // Save regular XP gain activity if no level up
          await saveUserActivity({
            id: `act-xp-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: user.id,
            type: "course",
            title: `Earned ${amount} XP`,
            description: `XP gained from platform activity`,
            date: new Date().toISOString(),
            tokensEarned: 0,
            details: {
              xpAmount: amount,
              currentLevel: result.newLevel
            }
          });
        }
      }
    } catch (error) {
      console.error("Error adding XP:", error);
    }
  };
  
  const refreshUser = async () => {
    if (publicKey) {
      try {
        // Get fresh user data from Firebase
        let refreshedUser = await getUser(publicKey.toString());
        
        // If not found in Firebase, create new user
        if (!refreshedUser) {
          const address = publicKey.toString();
          refreshedUser = {
            id: address,
            address: address,
            xp: 0,
            level: 1,
            stage: "Spark",
            loginStreak: 0,
            tokensEarned: 0,
            tokens: 0,
            timeSaved: 0,
            tasksCompleted: 0,
            insightValue: 0,
            leetcodeVerified: false,
            signatureVerified: false,
            hasReceivedAirdrop: false,
            avatarUrl: generateAvatarUrl(address)
          };
          
          // Save to Firebase for future use
          await saveUser(refreshedUser);
        } else if (!refreshedUser.avatarUrl) {
          // Generate avatar if missing
          refreshedUser.avatarUrl = generateAvatarUrl(refreshedUser.address);
          await saveUser(refreshedUser);
        }
        
        if (refreshedUser) {
          // Set stage based on level
          refreshedUser = {
            ...refreshedUser,
            stage: getUserStage(refreshedUser.level) as User['stage']
          };
          
          // Set signature verified state based on user data
          setSignatureVerified(refreshedUser.signatureVerified || false);
          
          setUser(refreshedUser);
          
          // Also refresh token balance if signature is verified
          if (refreshedUser.signatureVerified) {
            await fetchTokenBalance();
          }
        }
      } catch (error) {
        console.error("Error refreshing user:", error);
      }
    }
  };
  
  // Check for token balance updates periodically if signature is verified
  useEffect(() => {
    if (connected && publicKey && signatureVerified) {
      // Initial fetch
      fetchTokenBalance();
      
      // Set up periodic refresh (every 30 seconds)
      const intervalId = setInterval(() => {
        fetchTokenBalance();
      }, 30000);
      
      // Clean up interval
      return () => clearInterval(intervalId);
    }
  }, [connected, publicKey, signatureVerified]);
  
  const selectUserRole = async (role: "member" | "sponsor") => {
    if (!user) return;
    
    try {
      console.log(`User selecting role: ${role}`);
      
      // Update user in database first to ensure role is saved
      const updatedUser: User = {
        ...user,
        role
      };
      
      await saveUser(updatedUser);
      // Update local state with the updated user
      setUser(updatedUser);
      
      toast.success(`You've joined as a ${role}!`);
      
      // Show appropriate next steps based on role
      if (role === "sponsor") {
        toast.info('You can now create contests for the community.');
        // Role selected, so hide the selection modal and reset the required flag
        setShowRoleSelection(false);
        setRoleSelectionRequired(false);
        console.log("Role selection completed - unblocking app interaction");
        return;
      } 
      
      // For members, proceed with verification and airdrop
      toast.info('Start completing tasks to earn rewards!');
      
      // Role selected, so hide the selection modal and reset the required flag
      setShowRoleSelection(false);
      setRoleSelectionRequired(false);
      console.log("Role selection completed - unblocking app interaction");
      
      console.log("User is a member, verifying signature for airdrop");
      
      // First verify signature if needed
      let isVerified = user.signatureVerified || false;
      if (!isVerified) {
        isVerified = await verifySignature();
        console.log("Signature verification result:", isVerified);
      }
      
      if (isVerified) {
        // Get the latest user data from the database to ensure we have the most current hasReceivedAirdrop value
        const refreshedUser = await getUser(user.id);
        console.log("Refreshed user data:", refreshedUser);
        
        if (refreshedUser && !refreshedUser.hasReceivedAirdrop) {
          // Update local state with refreshed user data
          setUser(refreshedUser);
          console.log("User verified and has not received airdrop, proceeding with airdrop");
          
          // Proceed with airdrop
          const airdropResult = await airdropTokens();
          console.log("Airdrop result:", airdropResult);
        } else if (refreshedUser) {
          console.log("User already received airdrop according to refreshed data");
          if (refreshedUser.hasReceivedAirdrop) {
            toast.info("You've already received your airdrop tokens");
          }
          // Ensure local state is updated  
          setUser(refreshedUser);
        }
      } else {
        console.log("User signature not verified, cannot proceed with airdrop");
        toast.info("Please verify your wallet signature to receive your airdrop");
      }
    } catch (error) {
      console.error("Error updating user role:", error);
      toast.error("Failed to update role. Please try again.");
    }
  };

  // Create a wrapper component to conditionally render children
  const AppContent = ({ children }: { children: ReactNode }) => {
    // If role selection is required, render only the children but with a blocking overlay
    if (roleSelectionRequired && connected) {
      console.log("Role selection required - blocking app interaction");
      return (
        <div className="relative w-full h-full">
          {/* Render children but with pointer-events-none to prevent interaction */}
          <div className="pointer-events-none" aria-hidden="true">
            {children}
          </div>
          
          {/* Optional semi-transparent overlay to visually indicate app is blocked */}
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40"></div>
        </div>
      );
    }
    
    // Normal rendering when no role selection is required
    return <>{children}</>;
  };

  // Function to check if user is registered
  useEffect(() => {
    if (publicKey && connected) {
      localStorage.setItem('connectedAddress', publicKey.toString());
      handleWalletConnected(publicKey.toString());
    } else {
      localStorage.removeItem('connectedAddress');
    }
  }, [publicKey, connected]);

  const updateRole = async (role: 'member' | 'sponsor') => {
    if (!user) return false;
    
    try {
      // Check if role is already set
      if (user.role === role) {
        console.log(`User is already a ${role}, no update needed`);
        return true;
      }
      
      const updatedUser = {
        ...user,
        role
      };
      
      // Save to database first
      await saveUser(updatedUser);
      // Update local state
      setUser(updatedUser);
      
      toast.success(`You're now registered as a ${role}!`);
      
      // If the user is a sponsor, we're done
      if (role !== 'member') {
        console.log("User is a sponsor, no airdrop needed");
        return true;
      }
      
      // For members, proceed with verification and airdrop
      console.log("User is now a member, verifying signature for airdrop");
      
      // First verify signature if needed
      let isVerified = user.signatureVerified || false;
      if (!isVerified) {
        isVerified = await verifySignature();
        console.log("Signature verification result:", isVerified);
      }
      
      if (isVerified) {
        // Get the latest user data from the database to ensure we have the most current hasReceivedAirdrop value
        const refreshedUser = await getUser(user.id);
        console.log("Refreshed user data for airdrop check:", refreshedUser);
        
        if (refreshedUser && !refreshedUser.hasReceivedAirdrop) {
          // Update local state with refreshed user data
          setUser(refreshedUser);
          console.log("User verified and has not received airdrop, proceeding with airdrop");
          
          // Proceed with airdrop
          const airdropResult = await airdropTokens();
          console.log("Airdrop result:", airdropResult);
        } else if (refreshedUser) {
          console.log("User already received airdrop according to refreshed data");
          if (refreshedUser.hasReceivedAirdrop) {
            toast.info("You've already received your airdrop tokens");
          }
          // Ensure local state is updated  
          setUser(refreshedUser);
        }
      } else {
        console.log("User signature not verified, cannot proceed with airdrop");
        toast.info("Please verify your wallet signature to receive your airdrop");
      }
      
      return true;
    } catch (error) {
      console.error("Error updating role:", error);
      toast.error("Failed to update your role. Please try again.");
      return false;
    }
  };

  return (
    <Web3Context.Provider 
      value={{ 
        isConnected: connected, 
        connecting: connecting, 
        address: publicKey?.toString() || null, 
        user,
        connectWallet, 
        disconnectWallet,
        refreshUser,
        updateUsername,
        addUserXP,
        tokenBalance,
        fetchTokenBalance,
        signatureVerified,
        verifyingSignature,
        verifySignature,
        airdropInProgress,
        selectUserRole,
        airdropTokens,
        updateRole,
        checkDailyLogin
      }}
    >
      <AppContent>
        {children}
      </AppContent>
      
      {/* Level Up Dialog */}
      <LevelUpDialog 
        level={newLevel}
        open={showLevelUp}
        onOpenChange={setShowLevelUp}
      />
      
      {/* Role Selection Modal */}
      <RoleSelectionModal
        isOpen={showRoleSelection}
        onClose={() => {
          // Only allow closing if not required
          if (!roleSelectionRequired) {
            setShowRoleSelection(false);
          }
        }}
        onRoleSelect={selectUserRole}
        isRequired={roleSelectionRequired}
      />
      
      {/* Airdrop dialog */}
      <AirdropDialog 
        amount={airdropAmount} 
        txSignature={airdropTxSignature} 
        open={showAirdropDialog} 
        onOpenChange={setShowAirdropDialog} 
      />
    </Web3Context.Provider>
  );
};

// Add TypeScript interface for Solana window object
declare global {
  interface Window {
    solana?: any;
  }
}

// Export the provider for use in App.tsx
export const Web3Provider = Web3ProviderWrapper;
