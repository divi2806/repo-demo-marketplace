import { User, Task, LeaderboardEntry } from "../types";
import { calculateLevel, calculateInsightValue, getRandomToken, getUserStage } from "./web3Utils";

// Helper function to generate Solana-style wallet addresses
const generateSolanaAddress = (): string => {
  // Generate a random string of characters that resembles a Solana address
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 44; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Mock users for testing
export const mockUsers: User[] = [
  {
    id: "1",
    address: "DZAybEAWiABSY9TLghKYZwA6wr1tELFUpB2fnsLtWeir",
    username: "user_DZAy..Weir",
    avatarUrl: "https://api.dicebear.com/6.x/avataaars/svg?seed=crypto_coder",
    level: 5,
    xp: 2500,
    tokensEarned: 75.5,
    tokens: 75.5,
    timeSaved: 120,
    tasksCompleted: 42,
    insightValue: calculateInsightValue(75.5),
    leetcodeVerified: true,
    leetcodeUsername: "crypto_coder",
    stage: "Glow"
  },
  {
    id: "2",
    address: "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin",
    username: "user_9xQe..VFin",
    avatarUrl: "https://api.dicebear.com/6.x/avataaars/svg?seed=web3_dev",
    level: 7,
    xp: 4900,
    tokensEarned: 120.2,
    tokens: 120.2,
    timeSaved: 210,
    tasksCompleted: 65,
    insightValue: calculateInsightValue(120.2),
    leetcodeVerified: true,
    leetcodeUsername: "web3_dev",
    stage: "Blaze"
  },
  {
    id: "3",
    address: "HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH",
    username: "user_HN7c..YWrH",
    avatarUrl: "https://api.dicebear.com/6.x/avataaars/svg?seed=blockchain_builder",
    level: 3,
    xp: 900,
    tokensEarned: 30.8,
    tokens: 30.8,
    timeSaved: 45,
    tasksCompleted: 18,
    insightValue: calculateInsightValue(30.8),
    leetcodeVerified: false,
    stage: "Spark"
  }
];

// Generate a consistent avatar URL using DiceBear API
const generateAvatarUrl = (seed: string): string => {
  // Use simple format that's known to work
  return `https://api.dicebear.com/6.x/avataaars/svg?seed=${seed}`;
};

// Generate mock leaderboard data
export const generateMockLeaderboard = (): LeaderboardEntry[] => {
  const entries: LeaderboardEntry[] = [];
  
  // Generate 30 mock entries
  for (let i = 0; i < 30; i++) {
    // Generate a Solana-style address
    const address = generateRandomSolanaAddress();
    
    // Create a username from the address
    const firstFour = address.substring(0, 4);
    const lastFour = address.substring(address.length - 4);
    const username = `user_${firstFour}${lastFour}`;
    
    // Generate random values for the entry
    const level = Math.floor(Math.random() * 20) + 1; // Level 1-20
    const tasksCompleted = Math.floor(Math.random() * 200) + 10; // 10-210 tasks
    const tokensEarned = Math.floor(Math.random() * 350) + 50; // 50-400 tokens
    const insightValue = parseFloat((Math.random() * 4 + 1).toFixed(2)); // $1-$5
    
    // Determine stage based on level
    let stage: "Spark" | "Glow" | "Blaze" | "Nova" | "Orbit" = "Spark";
    if (level <= 3) stage = "Spark";
    else if (level <= 7) stage = "Glow";
    else if (level <= 12) stage = "Blaze";
    else if (level <= 18) stage = "Nova";
    else stage = "Orbit";
    
    // Generate avatar URL using the address as seed
    const avatarUrl = generateAvatarUrl(address);
    
    // Ensure all users have some activity in each category
    // This ensures all activity icons will be displayed
    const leetcodeActivity = Math.floor(Math.random() * 30) + 1; // At least 1
    const videosActivity = Math.floor(Math.random() * 25) + 1; // At least 1
    const coursesActivity = Math.floor(Math.random() * 15) + 1; // At least 1
    const contestsActivity = Math.floor(Math.random() * 10) + 1; // At least 1
    const agentsActivity = Math.floor(Math.random() * 5) + 1; // At least 1
    
    entries.push({
      address,
      username,
      rank: i + 1,
      level,
      tasksCompleted,
      tokensEarned,
      insightValue,
      avatarUrl,
      stage,
      activityBreakdown: {
        leetcode: leetcodeActivity,
        videos: videosActivity,
        courses: coursesActivity,
        contests: contestsActivity,
        agents: agentsActivity
      },
      joinDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(), // Random date within last 30 days
      lastActive: new Date(Date.now() - Math.random() * 5 * 24 * 60 * 60 * 1000).toISOString(), // Random date within last 5 days
      streak: Math.floor(Math.random() * 7) + 1
    });
  }
  
  // Sort by tokens earned (descending)
  return entries.sort((a, b) => b.tokensEarned - a.tokensEarned);
};

// Helper function to generate Solana-style wallet addresses
export const generateRandomSolanaAddress = (): string => {
  // Generate a random string of characters that resembles a Solana address
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 44; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Mock tasks
export const mockTasks: Task[] = [
  {
    id: "1",
    userId: "1",
    title: "Solve LeetCode Problem #217: Contains Duplicate",
    description: "Solve this array-based algorithm problem on LeetCode",
    type: "leetcode",
    status: "completed",
    reward: 10,
    xpReward: 100,
    url: "https://leetcode.com/problems/contains-duplicate/",
    dateCreated: "2023-08-15T10:30:00Z",
    dateCompleted: "2023-08-15T14:45:00Z",
    platformId: "217",
  },
  {
    id: "2",
    userId: "1",
    title: "Complete Coursera Module on Blockchain Fundamentals",
    description: "Finish Module 3 of the Blockchain Specialization course",
    type: "course",
    status: "pending",
    reward: 25,
    xpReward: 250,
    url: "https://www.coursera.org/learn/blockchain-foundations-and-use-cases",
    dateCreated: "2023-08-16T09:15:00Z",
  },
  {
    id: "3",
    userId: "1",
    title: "Watch Video on Web3 Performance Optimization",
    description: "Learn techniques to optimize dApps for better performance",
    type: "video",
    status: "verified",
    reward: 15,
    xpReward: 150,
    url: "https://www.youtube.com/watch?v=example",
    dateCreated: "2023-08-14T16:20:00Z",
    dateCompleted: "2023-08-14T17:45:00Z",
  },
];

// Function to simulate LeetCode verification
export const verifyLeetcode = async (username: string, token: string): Promise<boolean> => {
  // This would call a real API in production
  console.log(`Verifying LeetCode for ${username} with token ${token}`);
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate 80% success rate
      resolve(Math.random() > 0.2);
    }, 1500);
  });
};

// Function to simulate task verification
export const verifyTask = async (task: Task): Promise<boolean> => {
  console.log(`Verifying task: ${task.title}`);
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate 90% success rate
      resolve(Math.random() > 0.1);
    }, 2000);
  });
};

// Get the currently connected wallet address
export const getConnectedAddress = (): string | null => {
  // In a real app, this would get the address from Metamask
  return localStorage.getItem("connectedAddress");
};

// Set the connected wallet address
export const setConnectedAddress = (address: string): void => {
  localStorage.setItem("connectedAddress", address);
};

// Get the current user
export const getCurrentUser = (): User | null => {
  const address = getConnectedAddress();
  if (!address) return null;
  
  const user = mockUsers.find(u => u.address.toLowerCase() === address.toLowerCase());
  return user || null;
};

// Initialize a new user
export const initializeUser = (address: string): User => {
  const newUser: User = {
    id: Math.random().toString(36).substring(2, 10),
    address,
    level: 1,
    xp: 0,
    tokensEarned: 0,
    tokens: 0, // Added missing property
    timeSaved: 0,
    tasksCompleted: 0,
    insightValue: 0,
    leetcodeVerified: false,
    verificationToken: getRandomToken(),
    stage: "Spark"
  };
  
  mockUsers.push(newUser);
  return newUser;
};
