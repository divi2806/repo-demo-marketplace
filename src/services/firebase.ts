import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, query, where, doc, updateDoc, arrayUnion, getDoc, setDoc, orderBy, limit } from "firebase/firestore";
import { Agent, User, Task, UserActivity, UserTransaction } from "@/types";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCnDfjtEFJDEzp8hTLzbiiMl12UiO0Apwc",
  authDomain: "fir-auth-ccbfc.firebaseapp.com",
  projectId: "fir-auth-ccbfc",
  storageBucket: "fir-auth-ccbfc.firebasestorage.app",
  messagingSenderId: "506766226261",
  appId: "1:506766226261:web:dbfdcafb20bb5f3c2f75dc"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Collections
const usersCollection = collection(db, "users");
const agentsCollection = collection(db, "agents");
const chatMessagesCollection = collection(db, "chatMessages");
const contestsCollection = collection(db, "contests");
const quizAttemptsCollection = collection(db, "quizAttempts");
const userActivitiesCollection = collection(db, "userActivities");
const userTransactionsCollection = collection(db, "userTransactions");

// Updated to work with Privy embedded wallets
const checkWalletAuth = () => {
  // First, try to get the address from Privy context if available
  // This will be set by the PrivyWeb3Context when user is connected
  const privyAddress = localStorage.getItem('privy_wallet_address');
  if (privyAddress) {
    return privyAddress.toLowerCase();
  }
  
  // Fallback: Check if we have a Web3 wallet address in localStorage (legacy support)
  const connectedAddress = localStorage.getItem('connectedAddress');
  if (connectedAddress) {
    return connectedAddress.toLowerCase();
  }
  
  // Second fallback: try walletAuth object (used in some parts of the app)
  const walletAuth = localStorage.getItem('walletAuth');
  if (walletAuth) {
    try {
      const parsedAuth = JSON.parse(walletAuth);
      if (parsedAuth.address) {
        return parsedAuth.address.toLowerCase();
      }
    } catch (e) {
      console.error("Error parsing walletAuth", e);
    }
  }
  
  // If we get here, no wallet is connected - but instead of throwing an error,
  // we'll use a fallback approach for functions that need to continue
  
  // Check if we're in a function that has a userId parameter
  const stack = new Error().stack || '';
  const callerFunction = stack.split('\n')[2] || '';
  
  if (callerFunction.includes('saveUserActivity') || 
      callerFunction.includes('saveUserTransaction') || 
      callerFunction.includes('saveQuizAttempt')) {
    console.warn("No wallet address found in localStorage, using function parameter userId instead");
    // The functions will use the userId provided in their parameters
    return null;
  }
  
  // For other functions, we still need to throw an error
  throw new Error("Wallet not connected. Please connect your wallet first.");
};

// Get user by wallet address
export const getUser = async (userId: string) => {
  try {
    // Normalize the user ID (wallet address) to lowercase
    const normalizedId = userId.toLowerCase();
    
    const userDoc = doc(db, "users", normalizedId);
    const userSnapshot = await getDoc(userDoc);
    
    if (userSnapshot.exists()) {
      return userSnapshot.data() as User;
    }
    return null;
  } catch (error) {
    console.error("Error getting user:", error);
    return null;
  }
};

// Save user with wallet address as ID
export const saveUser = async (user: User) => {
  try {
    // Normalize the address to lowercase for document ID only
    const normalizedAddress = user.address.toLowerCase();
    
    // Use the normalized address as document ID, but DON'T modify the user object
    const userDoc = doc(usersCollection, normalizedAddress);
    
    // Remove any undefined values to prevent Firestore errors
    const userToSave = Object.fromEntries(
      Object.entries(user).filter(([_, value]) => value !== undefined)
    ) as User;
    
    // IMPORTANT: Make sure the address field in the saved document matches the document ID
    // This is required by the Firestore security rules: request.resource.data.address == userId
    
    // Save the user with address set to lowercase to match the document ID
    await setDoc(userDoc, { 
      ...userToSave, 
      id: normalizedAddress, 
      address: normalizedAddress // Ensure address is lowercase to match document ID
    }, { merge: true });
    
    return true;
  } catch (error) {
    console.error("Error saving user:", error);
    return false;
  }
};

export const updateUserXP = async (userId: string, xpToAdd: number) => {
  try {
    const normalizedId = userId.toLowerCase();
    const userDoc = doc(usersCollection, normalizedId);
    const userSnapshot = await getDoc(userDoc);
    
    if (userSnapshot.exists()) {
      const userData = userSnapshot.data() as User;
      const currentXP = userData.xp || 0;
      const newXP = currentXP + xpToAdd;
      const oldLevel = userData.level;
      const newLevel = Math.floor(Math.sqrt(newXP / 100)) + 1;
      
      await updateDoc(userDoc, {
        xp: newXP,
        level: newLevel
      });
      
      return {
        success: true,
        oldXP: currentXP,
        newXP,
        oldLevel,
        newLevel
      };
    }
    
    return { success: false };
  } catch (error) {
    console.error("Error updating user XP:", error);
    return { success: false };
  }
};

// Agent functions
export const saveAgent = async (agent: Agent) => {
  try {
    const walletAddress = checkWalletAuth();
    
    // Add creator's wallet address to creatorId instead of createdBy
    agent.creatorId = walletAddress;
    
    if (agent.id) {
      // Update existing agent
      const agentDoc = doc(agentsCollection, agent.id);
      await setDoc(agentDoc, agent, { merge: true });
    } else {
      // Add new agent with generated ID
      await addDoc(agentsCollection, {
        ...agent,
        dateCreated: new Date().toISOString(),
        purchasedBy: agent.purchasedBy || []
      });
    }
    return true;
  } catch (error) {
    console.error("Error saving agent:", error);
    return false;
  }
};

export const getAgents = async () => {
  try {
    const querySnapshot = await getDocs(agentsCollection);
    const agents: Agent[] = [];
    
    querySnapshot.forEach((doc) => {
      const agent = { id: doc.id, ...doc.data() } as Agent;
      agents.push(agent);
    });
    
    return agents;
  } catch (error) {
    console.error("Error getting agents:", error);
    return [];
  }
};

export const purchaseAgent = async (agentId: string, userId: string) => {
  try {
    const walletAddress = checkWalletAuth();
    
    const agentDoc = doc(agentsCollection, agentId);
    await updateDoc(agentDoc, {
      purchasedBy: arrayUnion(walletAddress)
    });
    return true;
  } catch (error) {
    console.error("Error purchasing agent:", error);
    return false;
  }
};

// Chat message functions
export interface ChatMessage {
  id?: string;
  userId: string;
  sender: "user" | "zappy";
  content: string;
  timestamp: string;
}

export const saveChatMessage = async (message: ChatMessage) => {
  try {
    const walletAddress = checkWalletAuth();
    
    await addDoc(chatMessagesCollection, {
      ...message,
      userId: walletAddress, // Ensure the userId is the wallet address
      timestamp: message.timestamp || new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error("Error saving chat message:", error);
    return false;
  }
};

export const getUserChatHistory = async (userId: string) => {
  try {
    const normalizedId = userId.toLowerCase();
    
    const q = query(
      chatMessagesCollection, 
      where("userId", "==", normalizedId),
      orderBy("timestamp", "asc")
    );
    
    const querySnapshot = await getDocs(q);
    const messages: ChatMessage[] = [];
    
    querySnapshot.forEach((doc) => {
      messages.push({ id: doc.id, ...doc.data() } as ChatMessage);
    });
    
    return messages;
  } catch (error) {
    console.error("Error getting chat history:", error);
    return [];
  }
};

// Quiz attempt functions
export interface QuizAttempt {
  id?: string;
  userId: string;
  taskId: string;
  score: number;
  totalQuestions: number;
  passed: boolean;
  attemptNumber: number;
  timestamp: string;
  reward?: number;  // Added the reward property
  txHash?: string;  // Added the txHash property
}

export const saveQuizAttempt = async (attempt: QuizAttempt) => {
  try {
    // Try to get wallet address, but don't throw if not available
    let userId = attempt.userId;
    
    try {
      const walletAddress = checkWalletAuth();
      if (walletAddress) {
        userId = walletAddress;
      }
    } catch (error) {
      // If checkWalletAuth throws an error, just use the provided userId
      console.warn("No wallet connected, using provided userId for quiz attempt");
      if (!userId) {
        console.error("No userId provided for quiz attempt and no wallet connected");
        throw new Error("User ID is required for saving quiz attempt");
      }
    }
    
    await addDoc(quizAttemptsCollection, {
      ...attempt,
      userId: userId, // Use the determined userId
      timestamp: attempt.timestamp || new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error("Error saving quiz attempt:", error);
    return false;
  }
};

export const getQuizAttempts = async (userId: string, taskId: string) => {
  try {
    const normalizedId = userId.toLowerCase();
    
    const q = query(
      quizAttemptsCollection,
      where("userId", "==", normalizedId),
      where("taskId", "==", taskId),
      orderBy("timestamp", "desc")
    );
    
    const querySnapshot = await getDocs(q);
    const attempts: QuizAttempt[] = [];
    
    querySnapshot.forEach((doc) => {
      attempts.push({ id: doc.id, ...doc.data() } as QuizAttempt);
    });
    
    return attempts;
  } catch (error) {
    console.error("Error getting quiz attempts:", error);
    return [];
  }
};

export const getLatestQuizAttempt = async (userId: string, taskId: string) => {
  try {
    const normalizedId = userId.toLowerCase();
    
    const q = query(
      quizAttemptsCollection,
      where("userId", "==", normalizedId),
      where("taskId", "==", taskId),
      orderBy("timestamp", "desc"),
      limit(1)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return null;
    }
    
    return { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as QuizAttempt;
  } catch (error) {
    console.error("Error getting latest quiz attempt:", error);
    return null;
  }
};

// Check if user has a connected wallet
export const isUserAuthenticated = () => {
  const walletAddress = localStorage.getItem('connectedAddress');
  return walletAddress !== null;
};

// Get current wallet address
export const getCurrentUserId = () => {
  return localStorage.getItem('connectedAddress')?.toLowerCase() || null;
};

// User activity and transaction functions
export const saveUserActivity = async (activity: UserActivity) => {
  try {
    // Try to get wallet address, but don't throw if not available
    const walletAddress = checkWalletAuth();
    
    // If we have a wallet address, use it. Otherwise, use the provided userId
    if (walletAddress) {
      activity.userId = walletAddress;
    } else if (!activity.userId) {
      console.error("No userId provided for activity and no wallet connected");
      throw new Error("User ID is required for saving activity");
    }
    
    // Add the activity to Firestore
    const docRef = await addDoc(userActivitiesCollection, {
      ...activity,
      date: activity.date || new Date().toISOString()
    });
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error saving user activity:", error);
    return { success: false, error };
  }
};

export const saveUserTransaction = async (transaction: UserTransaction) => {
  try {
    // Try to get wallet address, but don't throw if not available
    const walletAddress = checkWalletAuth();
    
    // If we have a wallet address, use it. Otherwise, use the provided userId
    let userId = transaction.userId;
    if (walletAddress) {
      userId = walletAddress;
      transaction.userId = walletAddress;
    } else if (!transaction.userId) {
      console.error("No userId provided for transaction and no wallet connected");
      throw new Error("User ID is required for saving transaction");
    }
    
    // Add the transaction to Firestore
    const docRef = await addDoc(userTransactionsCollection, {
      ...transaction,
      date: transaction.date || new Date().toISOString()
    });
    
    // Update user's token balance
    const userDoc = doc(usersCollection, userId);
    const userSnapshot = await getDoc(userDoc);
    
    if (userSnapshot.exists()) {
      const userData = userSnapshot.data() as User;
      const currentTokens = userData.tokens || 0;
      const tokensEarned = userData.tokensEarned || 0;
      
      // Update tokens based on transaction type
      if (transaction.type === "earning") {
        await updateDoc(userDoc, {
          tokens: currentTokens + transaction.amount,
          tokensEarned: tokensEarned + transaction.amount
        });
      } else if (transaction.type === "spending") {
        await updateDoc(userDoc, {
          tokens: Math.max(0, currentTokens - transaction.amount)
        });
        
        // If this is a contest entry, update the user's contest participation count
        if (transaction.source === "Contest Entry") {
          await updateDoc(userDoc, {
            contestsJoined: (userData.contestsJoined || 0) + 1
          });
        }
        
        // If this is an agent purchase, update the user's purchased agents count
        if (transaction.source === "Agent Purchase") {
          await updateDoc(userDoc, {
            agentsPurchased: (userData.agentsPurchased || 0) + 1
          });
        }
      }
    }
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error saving user transaction:", error);
    return { success: false, error };
  }
};

export const getUserActivities = async (userId: string, limitCount = 10) => {
  try {
    const normalizedId = userId.toLowerCase();
    
    const q = query(
      userActivitiesCollection,
      where("userId", "==", normalizedId),
      orderBy("date", "desc"),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const activities: UserActivity[] = [];
    
    querySnapshot.forEach((doc) => {
      activities.push({ id: doc.id, ...doc.data() } as UserActivity);
    });
    
    return activities;
  } catch (error) {
    console.error("Error getting user activities:", error);
    return [];
  }
};

export const getUserTransactions = async (userId: string, limitCount = 10) => {
  try {
    const normalizedId = userId.toLowerCase();
    
    const q = query(
      userTransactionsCollection,
      where("userId", "==", normalizedId),
      orderBy("date", "desc"),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const transactions: UserTransaction[] = [];
    
    querySnapshot.forEach((doc) => {
      transactions.push({ id: doc.id, ...doc.data() } as UserTransaction);
    });
    
    return transactions;
  } catch (error) {
    console.error("Error getting user transactions:", error);
    return [];
  }
};

export default {
  db,
  saveUser,
  getUser,
  updateUserXP,
  saveAgent,
  getAgents,
  purchaseAgent,
  saveChatMessage,
  getUserChatHistory,
  saveQuizAttempt,
  getQuizAttempts,
  getLatestQuizAttempt,
  isUserAuthenticated,
  getCurrentUserId,
  saveUserActivity,
  saveUserTransaction,
  getUserActivities,
  getUserTransactions
};
