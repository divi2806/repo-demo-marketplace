import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { usePrivy, useCreateWallet } from '@privy-io/react-auth';
import { useSolanaWallets } from '@privy-io/react-auth/solana';
import { toast } from 'sonner';
import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';
import { saveUser, getUser, updateUserXP, saveUserActivity, saveUserTransaction } from '@/services/firebase';
import { getUserStage, getStageEmoji, calculateInsightValue, getRandomToken } from '@/lib/web3Utils';
import LevelUpDialog from '@/components/notifications/LevelUpDialog';
import AirdropDialog from '@/components/notifications/AirdropDialog';
import DailyLoginDialog from '@/components/notifications/DailyLoginDialog';
import RoleSelectionModal from "@/components/modals/RoleSelectionModal";
import { User } from '@/types';
import { Buffer } from 'buffer';
import usePrivyTransactions from '@/hooks/usePrivyTransactions';
import MemberOnboardingModal from "@/components/modals/MemberOnboardingModal";
import SponsorOnboardingModal from "@/components/modals/SponsorOnboardingModal";
import { useNavigate } from 'react-router-dom';

// Define the Solana devnet cluster
const SOLANA_NETWORK = 'devnet';
const SOLANA_ENDPOINT = clusterApiUrl(SOLANA_NETWORK);

// Token contract address
const TOKEN_MINT_ADDRESS = 'FGn3YwW5iMDe2Sz7ekYTV8ZvAdmQmzeSGpFEsAjHEQnm';

// Backend configuration
const BACKEND_URL = 'https://taskfi-backend-333055764507.asia-south2.run.app';

interface PrivyWeb3ContextType {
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
  airdropInProgress: boolean;
  selectUserRole: (role: "member" | "sponsor") => Promise<void>;
  airdropTokens: () => Promise<boolean>;
  updateRole: (role: 'member' | 'sponsor') => Promise<boolean>;
  checkDailyLogin: (currentUser: User, currentWalletAddress: string) => Promise<User>;
}

const PrivyWeb3Context = createContext<PrivyWeb3ContextType>({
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
  airdropInProgress: false,
  selectUserRole: async () => {},
  airdropTokens: async () => false,
  updateRole: async () => false,
  checkDailyLogin: async (user: User, currentWalletAddress: string) => user
});

export const useWeb3 = () => useContext(PrivyWeb3Context);

// PrivyWeb3Provider component that provides Privy wallet context
export const Web3ProviderWrapper = ({ children }: { children: ReactNode }) => {
  return (
    <PrivyWeb3ProviderImplementation>
      {children}
    </PrivyWeb3ProviderImplementation>
  );
};

// Implementation of the PrivyWeb3Provider
const PrivyWeb3ProviderImplementation = ({ children }: { children: ReactNode }) => {
  const { authenticated, ready, user: privyUser, login, logout } = usePrivy();
  const { wallets } = useSolanaWallets();
  const { transferTokens: privyTransferTokens, requestSolAirdrop } = usePrivyTransactions();
  const { createWallet } = useCreateWallet({
    onSuccess: (wallet) => {
      console.log('✅ Wallet created successfully:', wallet);
      toast.success('Wallet created successfully!');
    },
    onError: (error) => {
      console.error('❌ Wallet creation failed:', error);
      toast.error('Failed to create wallet');
    }
  });
  
  const [user, setUser] = useState<User | null>(null);
  const [dailyLoginChecked, setDailyLoginChecked] = useState<boolean>(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [newLevel, setNewLevel] = useState<number>(0);
  const [tokenBalance, setTokenBalance] = useState<string>("0");
  const [airdropInProgress, setAirdropInProgress] = useState<boolean>(false);
  const [showRoleSelection, setShowRoleSelection] = useState<boolean>(false);
  const [roleSelectionRequired, setRoleSelectionRequired] = useState<boolean>(false);
  const [showLevelDialog, setShowLevelDialog] = useState<boolean>(false);
  const [showAirdropDialog, setShowAirdropDialog] = useState(false);
  const [airdropAmount, setAirdropAmount] = useState(0);
  const [airdropTxSignature, setAirdropTxSignature] = useState("");
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [showMemberOnboarding, setShowMemberOnboarding] = useState<boolean>(false);
  const [showSponsorOnboarding, setShowSponsorOnboarding] = useState<boolean>(false);
  const [walletInitialized, setWalletInitialized] = useState<boolean>(false);
  const [redirectPending, setRedirectPending] = useState<boolean>(false);
  
  // Daily login dialog state
  const [showDailyLoginDialog, setShowDailyLoginDialog] = useState<boolean>(false);
  const [dailyLoginTokens, setDailyLoginTokens] = useState<number>(0);
  const [dailyLoginXP, setDailyLoginXP] = useState<number>(0);
  const [dailyLoginStreak, setDailyLoginStreak] = useState<number>(1);
  const [dailyLoginStreakBonus, setDailyLoginStreakBonus] = useState<number>(0);
  const [dailyLoginTxSignature, setDailyLoginTxSignature] = useState<string>("");
  
  // Find embedded Solana wallet
  const embeddedWallet = wallets.find(wallet => wallet.walletClientType === 'privy');
  
  // Function to fetch the token balance
  const fetchTokenBalance = async (): Promise<void> => {
    if (!walletAddress || !authenticated) return;
    
    try {
      const { default: PrivyTokenService } = await import('@/lib/privyTokenService');
      const balance = await PrivyTokenService.getTokenBalance(walletAddress);
      const formattedBalance = balance.toFixed(2);
      setTokenBalance(formattedBalance);
    } catch (error) {
      console.error("Error fetching token balance:", error);
      setTokenBalance("0.00");
    }
  };

  // Generate avatar URL based on address
  const generateAvatarUrl = (address: string): string => {
    const seed = address.slice(0, 8);
    return `https://api.dicebear.com/6.x/avataaars/svg?seed=${seed}`;
  };

  // Function to airdrop tokens to users using real backend API
  const airdropTokens = async (): Promise<boolean> => {
    if (!user) {
      console.error("❌ Airdrop failed: No user data");
      toast.error("User data not available");
      return false;
    }
    
    // Ensure user has a role before proceeding
    if (!user.role) {
      console.error("❌ Airdrop failed: User has no role");
      toast.error("Please select a role before receiving tokens");
      
      // Show role selection if needed
      setRoleSelectionRequired(true);
      setShowRoleSelection(true);
      return false;
    }
    
    // Use the function with current user data
    return await airdropTokensForUser(user);
  };

  // Check daily login and award tokens with real backend API
  const checkDailyLogin = async (currentUser: User, currentWalletAddress: string): Promise<User> => {
    if (dailyLoginChecked) return currentUser;
    
    setDailyLoginChecked(true);
    
    // Skip daily login rewards for sponsors
    if (currentUser.role === "sponsor") {
      console.log("User is a sponsor, skipping daily login rewards");
      return currentUser;
    }
    
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    if (currentUser.lastLoginDate === today) {
      console.log("User already logged in today");
      return currentUser;
    }
    
    try {
      console.log("🎁 User first login today, awarding daily login bonus");
      
      const loginTokens = 5;
      const loginXP = 10;
      
      // IMPORTANT: Use the provided wallet address parameter which preserves the original case
      // NOT currentUser.address which is lowercase from Firestore
      console.log(`Using original wallet address for daily reward: ${currentWalletAddress}`);
      
      const response = await fetch(`${BACKEND_URL}/api/daily-reward`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userAddress: currentWalletAddress, // Use the directly provided wallet address
          amount: loginTokens
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        
        if (result && result.signature) {
          const loginStreak = (currentUser.loginStreak || 0) + 1;
          
          let streakBonus = 0;
          if (loginStreak % 7 === 0) {
            streakBonus = 10;
          } else if (loginStreak % 30 === 0) {
            streakBonus = 50;
          }
          
          const updatedUser = {
            ...currentUser,
            lastLoginDate: today,
            loginStreak: loginStreak,
            xp: (currentUser.xp || 0) + loginXP
          };
          
          await saveUser(updatedUser);
          
          await saveUserTransaction({
            id: `login-${Date.now()}`,
            userId: currentUser.id,
            type: 'earning',
            amount: loginTokens + streakBonus,
            date: now.toISOString(),
            description: `Daily login reward${streakBonus > 0 ? ` (including ${streakBonus} streak bonus)` : ''}`,
            source: 'Daily Login'
          });
          
          await saveUserActivity({
            id: `activity-login-${Date.now()}`,
            userId: currentUser.id,
            type: 'account',
            title: 'Daily Login Bonus',
            description: `Received ${loginTokens} tokens and ${loginXP} XP for daily login${
              streakBonus > 0 ? ` (plus ${streakBonus} token streak bonus)` : ''
            }`,
            date: now.toISOString(),
            tokensEarned: loginTokens + streakBonus
          });
          
          // Set daily login dialog state and show it
          setDailyLoginTokens(loginTokens);
          setDailyLoginXP(loginXP);
          setDailyLoginStreak(loginStreak);
          setDailyLoginStreakBonus(streakBonus);
          setDailyLoginTxSignature(result.signature);
          setShowDailyLoginDialog(true);
          
          // Update token balance after reward
          await fetchTokenBalance();
          
          return updatedUser;
        }
      }
      
      return currentUser;
    } catch (error) {
      console.error("❌ Error processing daily login rewards:", error);
      return currentUser;
    }
  };

  // Add XP to user with real level-up rewards from backend API
  const addUserXP = async (amount: number) => {
    if (!user || !walletAddress) return;
    
    try {
      const currentXP = user.xp || 0;
      const currentLevel = user.level || 1;
      
      // Update XP in database
      const result = await updateUserXP(user.id, amount);
      
      if (!result.success) {
        console.error("Failed to update user XP");
        toast.error("Failed to update XP");
        return;
      }
      
      const newXP = result.newXP;
      const newLevel = result.newLevel;
      
      // Update local user state
      setUser(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          xp: newXP,
          level: newLevel
        };
      });
      
      // Check if user leveled up
      if (newLevel > currentLevel) {
        console.log(`🎉 User leveled up from ${currentLevel} to ${newLevel}`);
        
        // Reward 5 tokens for each level gained
        const levelUpTokens = 5; // Fixed 5 tokens per level
        
        try {
          console.log(`💰 Sending ${levelUpTokens} tokens as level-up reward`);
          
          // Call backend API to transfer tokens
          const response = await fetch(`${BACKEND_URL}/api/level-reward`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              userAddress: walletAddress,
              amount: levelUpTokens,
              level: newLevel
            })
          });
          
          if (response.ok) {
            const result = await response.json();
            
            if (result && result.signature) {
              console.log(`✅ Level-up reward transaction successful: ${result.signature}`);
              
              // Save transaction record
              await saveUserTransaction({
                id: `levelup-${Date.now()}`,
                userId: user.id,
                type: 'earning',
                amount: levelUpTokens,
                date: new Date().toISOString(),
                description: `Level ${newLevel} reward`,
                source: 'Level Up',
                txHash: result.signature
              });
              
              // Generate special message based on milestone levels
              let specialReward = '';
              if (newLevel === 5) specialReward = ' 🌟 Spark level reached!';
              if (newLevel === 10) specialReward = ' 🚀 Nova level reached!';
              if (newLevel === 20) specialReward = ' 🌌 Orbit level reached!';
              if (newLevel === 50) specialReward = ' ⭐ Galaxy level reached!';
              
              // Save activity record
              await saveUserActivity({
                id: `activity-levelup-${Date.now()}`,
                userId: user.id,
                type: 'account',
                title: `Level Up! 🎉${specialReward}`,
                description: `Reached level ${newLevel} and earned ${levelUpTokens} TASK tokens${specialReward}`,
                date: new Date().toISOString(),
                tokensEarned: levelUpTokens
              });
              
              // Show level-up dialog
              setNewLevel(newLevel);
              setShowLevelDialog(true);
              
              // Show special toast for milestone levels
              if ([5, 10, 20, 50].includes(newLevel)) {
                toast.success(`🎊 Milestone reached! Level ${newLevel}${specialReward}`, {
                  duration: 5000
                });
              } else {
                toast.success(`Level Up! You've reached level ${newLevel} and earned ${levelUpTokens} TASK tokens!`);
              }
              
              // Update token balance
              await fetchTokenBalance();
            }
          } else {
            console.error("❌ Level reward transfer failed");
            
            // Still show level-up dialog even if token transfer failed
            setNewLevel(newLevel);
            setShowLevelDialog(true);
            toast.error("Failed to transfer level-up reward");
          }
        } catch (transferError) {
          console.error("❌ Error transferring level up reward:", transferError);
          setNewLevel(newLevel);
          setShowLevelDialog(true);
        }
      }
      
      // Show XP earned toast regardless of level up
      toast.success(`Earned ${amount} XP!`);
      
    } catch (error) {
      console.error("❌ Error adding XP:", error);
      toast.error("Failed to update XP");
    }
  };

  // Handle wallet connected successfully
  const handleWalletConnected = async (address: string): Promise<boolean> => {
    console.log(`🔗 Handling wallet connection for address: ${address}`);
    
    if (!address) {
      console.error("❌ Invalid address provided to handleWalletConnected");
      return false;
    }
    
    // Set the wallet address in state
    setWalletAddress(address);
    
    // Mark wallet as initialized to prevent repeated initialization attempts
    setWalletInitialized(true);
    
    try {
      // Check if user exists in database
      const existingUser = await getUser(address);
      
      if (existingUser) {
        console.log(`🔍 Existing user with role ${existingUser.role} logged in: ${address}`);
        
        // Update user state with the existing user data
        setUser(existingUser);
        
        // If user has a role, they don't need to select one
        if (existingUser.role) {
          setRoleSelectionRequired(false);
          setShowRoleSelection(false);
          console.log(`👤 Existing user with role ${existingUser.role} logged in today`);
          
          // Check if they've logged in today and handle daily rewards
          const updatedUser = await checkDailyLogin(existingUser, address);
          
          // Update user state with the updated user data (after daily login check)
          setUser(updatedUser);
        } else {
          // Existing user with no role needs to select one
          console.log("👤 Existing user needs to select a role");
          setRoleSelectionRequired(true);
          setShowRoleSelection(true);
        }
      } else {
        // Create new user if they don't exist
        console.log(`🆕 Creating new user with address: ${address}`);
        
        // Generate a username based on the wallet address
        const shortAddress = `${address.substring(0, 4)}...${address.substring(address.length - 4)}`;
        const username = `user_${shortAddress}`;
        
        // Generate avatar URL
        const avatarUrl = generateAvatarUrl(address);
        
        // Create new user object
        const newUser: User = {
          id: address,
          address: address,
          username: username,
          avatarUrl: avatarUrl,
          level: 1,
          xp: 0,
          tokensEarned: 0,
          tokens: 0,
          timeSaved: 0,
          tasksCompleted: 0,
          insightValue: 0,
          leetcodeVerified: false,
          stage: "Spark",
          verificationToken: getRandomToken(),
          lastLogin: new Date().toISOString(),
          loginStreak: 1,
          hasReceivedAirdrop: false,
          signatureVerified: false,
          achievements: {
            idList: []
          },
          activityBreakdown: {
            leetcode: 0,
            videos: 0,
            courses: 0,
            contests: 0,
            agents: 0
          }
        };
        
        // Save new user to database
        await saveUser(newUser);
        
        // Update user state with the new user
        setUser(newUser);
        
        // New users need to select a role
        console.log("👤 New user needs to select a role");
        setRoleSelectionRequired(true);
        setShowRoleSelection(true);
      }
      
      // Fetch token balance after user is set up
      await fetchTokenBalance();
      
      return true;
    } catch (error) {
      console.error("❌ Error handling wallet connection:", error);
      toast.error("Failed to connect wallet");
      return false;
    }
  };

  // Connect wallet
  const connectWallet = async () => {
    try {
      if (!authenticated) {
        await login();
      }
    } catch (error) {
      console.error("Error connecting wallet:", error);
      toast.error("Failed to connect wallet");
    }
  };
  
  // Disconnect wallet
  const disconnectWallet = () => {
    logout();
    setUser(null);
    setWalletAddress(null);
    setDailyLoginChecked(false);
    
    localStorage.removeItem('privy_wallet_address');
    localStorage.removeItem('connectedAddress');
    localStorage.removeItem('walletAuth');
  };
  
  // Update username
  const updateUsername = async (username: string) => {
    if (!user || !walletAddress) return;
    
    const updatedUser = {
      ...user,
      username
    };
    
    try {
      await saveUser(updatedUser);
      setUser(updatedUser);
      toast.success("Username updated successfully");
    } catch (error) {
      console.error("Error updating username:", error);
      toast.error("Failed to update username");
    }
  };
  
  // Refresh user data
  const refreshUser = async () => {
    if (!walletAddress) return;
    
    try {
      console.log("🔄 Refreshing user data for address:", walletAddress);
      const refreshedUser = await getUser(walletAddress);
      
      if (refreshedUser) {
        // Check if user is missing a verification token and add one if needed
        if (!refreshedUser.verificationToken) {
          console.log('User missing verification token, generating one...');
          refreshedUser.verificationToken = getRandomToken();
          await saveUser(refreshedUser);
          console.log('Added verification token:', refreshedUser.verificationToken);
        }
        
        // Log the received user data for debugging
        console.log("📊 Received user data from Firestore:", {
          xp: refreshedUser.xp,
          level: refreshedUser.level,
          tokensEarned: refreshedUser.tokensEarned,
          tasksCompleted: refreshedUser.tasksCompleted,
          insightValue: refreshedUser.insightValue,
          timeSaved: refreshedUser.timeSaved
        });
        
        // IMPORTANT: The address from Firestore will be lowercase (due to our saveUser function)
        // but we want to preserve the original case for the wallet address
        // for all blockchain operations and display purposes
        
        // Ensure all required fields have valid values
        const updatedUser = {
          ...refreshedUser,
          address: walletAddress, // Use the original wallet address with preserved case
          tokensEarned: refreshedUser.tokensEarned || 0,
          tasksCompleted: refreshedUser.tasksCompleted || 0,
          insightValue: refreshedUser.insightValue || 0,
          timeSaved: refreshedUser.timeSaved || 0
        };
        
        // Update the user state with the refreshed data
        setUser(updatedUser);
        
        // Refresh token balance
        fetchTokenBalance();
      }
    } catch (error) {
      console.error("Error refreshing user data:", error);
    }
  };
  
  // Handle user role selection
  const selectUserRole = async (role: "member" | "sponsor") => {
    try {
      console.log(`🎭 Selecting user role: ${role}`);
      
      if (!user) {
        console.error("No user found when selecting role");
        toast.error("User not authenticated");
        return;
      }
      
      // Update user role
      const updatedUser = {
        ...user,
        role: role
      };
      
      console.log(`Setting user role to: ${role}`);
      
      try {
        // Save the updated user to Firestore first
        await saveUser(updatedUser);
        
        // Wait a moment to ensure Firestore has processed the update
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Fetch the updated user data to confirm role was saved
        const confirmedUser = await getUser(user.address);
        
        if (!confirmedUser || confirmedUser.role !== role) {
          console.error("Role was not saved properly");
          toast.error("Failed to save your role. Please try again.");
          return;
        }
        
        // Update local state with confirmed user data
        setUser(confirmedUser);
        
        // Hide role selection dialog
        setShowRoleSelection(false);
        setRoleSelectionRequired(false);
        
        // Show success message
        toast.success(`You're now a ${role}! Processing your welcome tokens...`);
        
        // Start airdrop process with the confirmed user data
        console.log(`🎁 Starting airdrop for ${role} with confirmed user data`);
        await airdropTokensForUser(confirmedUser);
      } catch (error) {
        console.error("Error saving user role:", error);
        toast.error("Failed to save your role. Please try again.");
      }
    } catch (error) {
      console.error("Error selecting role:", error);
      toast.error("Failed to set user role");
    }
  };
  
  // Airdrop function that accepts user parameter to avoid state race conditions
  const airdropTokensForUser = async (targetUser: User): Promise<boolean> => {
    if (!targetUser) {
      console.error("❌ Airdrop failed: No user data available");
      toast.error("Could not complete airdrop. Please try again later.");
      return false;
    }

    // Verify the user has a role
    if (!targetUser.role) {
      console.error("❌ Airdrop failed: User has no role assigned");
      toast.error("Please select a role before receiving tokens");
      return false;
    }

    // Get the wallet address - prefer the one in state, but fall back to user object
    const effectiveWalletAddress = walletAddress || targetUser.address;
    
    if (!effectiveWalletAddress) {
      console.error("❌ Airdrop failed: No wallet address available");
      toast.error("Could not complete airdrop. Please try again later.");
      return false;
    }

    if (targetUser.hasReceivedAirdrop) {
      console.log("ℹ️ User has already received airdrop, skipping");
      toast.info("You've already received your welcome airdrop");
      return false;
    }

    try {
      setAirdropInProgress(true);
      
      console.log(`🎁 Starting airdrop of TASK tokens to wallet ${effectiveWalletAddress}`);
      console.log(`🎯 User role: ${targetUser.role}`);
      
      // Airdrop amount based on user role - 200 for members, 50 for sponsors
      const airdropAmount = targetUser.role === 'member' ? 200 : 50;
      setAirdropAmount(airdropAmount);
      
      console.log(`💰 Airdrop amount: ${airdropAmount} tokens`);
      
      // Show airdrop dialog while processing
      setShowAirdropDialog(true);
      toast.info(`🎁 Processing your ${airdropAmount} token airdrop...`);
      
      // Call backend API for real token airdrop
      console.log(`📡 Calling backend API: ${BACKEND_URL}/api/airdrop`);
      
      const response = await fetch(`${BACKEND_URL}/api/airdrop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userAddress: effectiveWalletAddress,
          amount: airdropAmount
        })
      });

      console.log(`📡 Backend response status: ${response.status}`);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Backend airdrop failed:', errorData);
        throw new Error(errorData.error || 'Airdrop request failed');
      }

      const result = await response.json();
      console.log('✅ Backend airdrop response:', result);
      
      if (result && result.signature) {
        setAirdropTxSignature(result.signature);
        
        console.log(`🎉 Airdrop transaction confirmed: ${result.signature}`);
        
        // Update user record to mark airdrop as received
        const finalUpdatedUser = {
          ...targetUser,
          hasReceivedAirdrop: true,
          tokensEarned: (targetUser.tokensEarned || 0) + airdropAmount,
          airdropTxSignature: result.signature
        };
        
        await saveUser(finalUpdatedUser);
        setUser(finalUpdatedUser);
        
        console.log('💾 User record updated with airdrop completion');
        
        // Save user activity
        await saveUserActivity({
          id: `activity-airdrop-${Date.now()}`,
          userId: targetUser.id,
          type: "account",
          title: "Welcome Token Airdrop",
          description: `Received ${airdropAmount} TASK tokens as a welcome gift`,
          date: new Date().toISOString(),
          tokensEarned: airdropAmount
        });
        
        // Save transaction record
        await saveUserTransaction({
          id: `tx-airdrop-${Date.now()}`,
          userId: targetUser.id,
          type: "earning",
          amount: airdropAmount,
          date: new Date().toISOString(),
          description: `Initial token airdrop for ${targetUser.role}`,
          source: 'Welcome Airdrop',
          txHash: result.signature
        });
        
        console.log('📝 Activity and transaction records saved');
        
        // Update token balance
        await fetchTokenBalance();
        
        toast.success(`🎉 Success! ${airdropAmount} tokens airdropped to your wallet!`);
        
        // Hide airdrop dialog after success
        setTimeout(() => {
          setShowAirdropDialog(false);
          
          // Show the appropriate onboarding modal based on user role
          // Only show if they haven't seen it before
          if (!targetUser.hasSeenOnboarding) {
            setTimeout(() => {
              console.log(`🚀 Showing onboarding for ${targetUser.role} role`);
              if (targetUser.role === 'member') {
                setShowMemberOnboarding(true);
              } else if (targetUser.role === 'sponsor') {
                setShowSponsorOnboarding(true);
              }
            }, 500);
          } else {
            // If they've seen onboarding already, navigate to dashboard
            console.log('✅ Airdrop completed successfully - no automatic redirects');
          }
        }, 2000);
        
        console.log(`✅ Successfully airdropped ${airdropAmount} TASK tokens to ${effectiveWalletAddress}`);
        console.log('🔄 Airdrop process completed');
        return true;
      } else {
        console.error("❌ Invalid response from backend - no signature");
        toast.error("Airdrop failed. Please try again later.");
        setShowAirdropDialog(false);
        return false;
      }
    } catch (error) {
      console.error("❌ Error during token airdrop:", error);
      toast.error("Airdrop failed. Please try again later.");
      setShowAirdropDialog(false);
      setAirdropInProgress(false);
      return false;
    }
  };

  // Update role
  const updateRole = async (role: 'member' | 'sponsor') => {
    if (!user || !walletAddress) {
      toast.error("Wallet not connected");
      return false;
    }
    
    try {
      const updatedUser = {
        ...user,
        role
      };
      
      // The saveUser function will ensure the address is lowercase in Firestore
      // while keeping the original case in our state
      await saveUser(updatedUser);
      
      // Keep the user state with the original address case
      setUser(updatedUser);
      toast.success(`You are now a ${role}!`);
      
      return true;
    } catch (error) {
      console.error("Error updating role:", error);
      toast.error("Failed to update role");
      return false;
    }
  };
  
  // Effect to handle Privy authentication changes
  useEffect(() => {
    console.log('🔄 Privy state changed:', { 
      ready, 
      authenticated, 
      solanaWalletsCount: wallets.length,
      embeddedSolanaWalletExists: !!embeddedWallet,
      privyUserExists: !!privyUser,
      walletInitialized
    });
    
    // Reset redirect pending flag on page load/reload
    if (!walletInitialized) {
      setRedirectPending(false);
    }
    
    // No loading indicator - removed to prevent UI issues
    
    if (wallets.length > 0) {
      console.log('🔍 All available SOLANA wallets:', wallets.map(w => ({
        address: w.address,
        clientType: w.walletClientType
      })));
    }
    
    if (ready && authenticated && !walletInitialized) {
      if (wallets.length > 0) {
        console.log('✅ Available Solana wallets:', wallets.map(w => ({ 
          address: w.address, 
          clientType: w.walletClientType
        })));
        
        if (embeddedWallet) {
          console.log('🎯 Found Solana embedded wallet:', {
            address: embeddedWallet.address,
            clientType: embeddedWallet.walletClientType
          });
          
          if (!walletAddress || walletAddress !== embeddedWallet.address) {
            console.log('🔗 Connecting SOLANA wallet with address:', embeddedWallet.address);
            handleWalletConnected(embeddedWallet.address);
            setWalletInitialized(true);
          }
        } else {
          console.error('❌ No Solana embedded wallet found');
          
          if (wallets.length > 0) {
            console.log('🔄 Using first available SOLANA wallet');
            const firstWallet = wallets[0];
            if (!walletAddress || walletAddress !== firstWallet.address) {
              handleWalletConnected(firstWallet.address);
              setWalletInitialized(true);
            }
          }
        }
      } else if (!walletInitialized) {
        console.warn('⚠️ User is authenticated but no SOLANA wallets found yet.');
        
        let attemptCount = 0;
        const maxAttempts = 5;
        
        const walletCreationInterval = setInterval(async () => {
          attemptCount++;
          console.log(`🔄 Wallet creation attempt ${attemptCount}/${maxAttempts}`);
          
          if (wallets.length > 0) {
            console.log('✅ Solana embedded wallet created successfully!');
            clearInterval(walletCreationInterval);
            
            const newEmbeddedWallet = wallets.find(w => w.walletClientType === 'privy');
            if (newEmbeddedWallet) {
              console.log('🎯 New Solana embedded wallet found:', newEmbeddedWallet.address);
              handleWalletConnected(newEmbeddedWallet.address);
              setWalletInitialized(true);
            }
            return;
          }
          
          if (attemptCount >= maxAttempts) {
            console.error('❌ Failed to detect Solana wallet after multiple attempts');
            clearInterval(walletCreationInterval);
            
            // Try to create a wallet manually as a last resort
            try {
              console.log('🔄 Attempting manual wallet creation...');
              await createWallet();
              console.log('✅ Manual wallet creation initiated');
            } catch (error) {
              console.error('❌ Manual wallet creation failed:', error);
              toast.error('Could not create a wallet. Please try again later.');
            }
          }
        }, 1000);
        
        // Clean up interval on component unmount
        return () => clearInterval(walletCreationInterval);
      }
    } else if (ready && !authenticated) {
      console.log("👋 User logged out, resetting state");
      setUser(null);
      setWalletAddress(null);
      setDailyLoginChecked(false);
      setShowRoleSelection(false);
      setRoleSelectionRequired(false);
      setWalletInitialized(false);
      setRedirectPending(false);
    }
  }, [ready, authenticated, wallets, embeddedWallet]);

  // Separate effect to handle wallet address changes to prevent infinite loops
  useEffect(() => {
    if (walletAddress && walletInitialized) {
      console.log('🔄 Wallet address updated:', walletAddress);
      fetchTokenBalance();
      
      // Clear any stale session flags
      setRedirectPending(false);
    }
  }, [walletAddress, walletInitialized]);
  
  // Add effect to handle route changes
  useEffect(() => {
    // Function to handle route changes
    const handleRouteChange = () => {
      console.log('📍 Route changed to:', window.location.pathname);
      setRedirectPending(false);
    };
    
    // Add event listeners for route changes
    window.addEventListener('popstate', handleRouteChange);
    
    // Clean up
    return () => {
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);
  
  return (
    <PrivyWeb3Context.Provider
      value={{
        isConnected: authenticated,
        connecting: !ready,
        address: walletAddress,
        user,
        connectWallet,
        disconnectWallet,
        refreshUser,
        updateUsername,
        addUserXP,
        tokenBalance,
        fetchTokenBalance,
        airdropInProgress,
        selectUserRole,
        airdropTokens,
        updateRole,
        checkDailyLogin,
      }}
    >
      {children}
      
      {/* Level Up Dialog */}
      <LevelUpDialog 
        level={newLevel}
        open={showLevelDialog}
        onOpenChange={setShowLevelDialog}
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
      
      {/* Airdrop Dialog */}
      {showAirdropDialog && (
        <AirdropDialog
          amount={airdropAmount}
          txSignature={airdropTxSignature}
          open={showAirdropDialog}
          onOpenChange={setShowAirdropDialog}
        />
      )}
      
      {/* Member Onboarding Modal */}
      <MemberOnboardingModal
        open={showMemberOnboarding}
        onOpenChange={(open) => {
          setShowMemberOnboarding(open);
          if (!open && user && !user.hasSeenOnboarding) {
            // Update user when they close the onboarding modal
            const updatedUser = {
              ...user,
              hasSeenOnboarding: true
            };
            saveUser(updatedUser).then(() => {
              setUser(updatedUser);
              // Navigate to appropriate page based on role after closing onboarding
              if (user.role === "sponsor") {
                window.location.replace('/sponsor');
              } else {
                window.location.replace('/dashboard');
              }
            });
          }
        }}
      />
      
      {/* Sponsor Onboarding Modal */}
      <SponsorOnboardingModal
        open={showSponsorOnboarding}
        onOpenChange={(open) => {
          setShowSponsorOnboarding(open);
          if (!open && user && !user.hasSeenOnboarding) {
            // Update user when they close the onboarding modal
            const updatedUser = {
              ...user,
              hasSeenOnboarding: true
            };
            saveUser(updatedUser).then(() => {
              setUser(updatedUser);
              // Navigate to appropriate page based on role after closing onboarding
              if (user.role === "sponsor") {
                window.location.replace('/sponsor');
              } else {
                window.location.replace('/dashboard');
              }
            });
          }
        }}
      />
      
      {/* Daily Login Dialog */}
      <DailyLoginDialog
        tokenAmount={dailyLoginTokens}
        xpAmount={dailyLoginXP}
        streak={dailyLoginStreak}
        streakBonus={dailyLoginStreakBonus}
        txSignature={dailyLoginTxSignature}
        open={showDailyLoginDialog}
        onOpenChange={setShowDailyLoginDialog}
      />
    </PrivyWeb3Context.Provider>
  );
};

export default PrivyWeb3ProviderImplementation; 