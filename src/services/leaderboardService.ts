import { LeaderboardEntry } from "@/types";
import { calculateLevel, calculateInsightValue, getUserStage, generateRandomSolanaAddress } from "@/lib/web3Utils";
import { generateMockLeaderboard } from "@/lib/mockData";
import { collection, query, orderBy, limit, getDocs, addDoc, setDoc, doc, where } from "firebase/firestore";
import firebaseService from "./firebase";

// Key for local storage
const LAST_ENTRY_ADDITION_KEY = 'taskfi_last_entry_addition';
const LEADERBOARD_ENTRIES_KEY = 'taskfi_leaderboard_entries';

// Firestore collection reference
const leaderboardCollection = collection(firebaseService.db, 'leaderboard');
const userDetailsCollection = collection(firebaseService.db, 'userDetails');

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

// Generate a consistent avatar URL using DiceBear API
const generateAvatarUrl = (seed: string): string => {
  // Use simple format that's known to work
  return `https://api.dicebear.com/6.x/avataaars/svg?seed=${seed}`;
};

// Store for the leaderboard entries
let leaderboardEntries: LeaderboardEntry[] = [];
let lastUpdateTimestamp = 0;

// Function to generate diverse activities for a user
export const generateDiverseActivities = (user: LeaderboardEntry) => {
  const activityCount = 15; // Generate 15 activities
  const activities = [];
  
  // Define diverse content for activities
  const leetcodeProblems = [
    { name: "Two Sum", difficulty: "Easy" },
    { name: "Add Two Numbers", difficulty: "Medium" },
    { name: "Longest Substring Without Repeating Characters", difficulty: "Medium" },
    { name: "Median of Two Sorted Arrays", difficulty: "Hard" },
    { name: "Longest Palindromic Substring", difficulty: "Medium" },
    { name: "ZigZag Conversion", difficulty: "Medium" },
    { name: "Reverse Integer", difficulty: "Medium" },
    { name: "String to Integer (atoi)", difficulty: "Medium" },
    { name: "Palindrome Number", difficulty: "Easy" },
    { name: "Regular Expression Matching", difficulty: "Hard" },
    { name: "Container With Most Water", difficulty: "Medium" },
    { name: "Integer to Roman", difficulty: "Medium" },
    { name: "Roman to Integer", difficulty: "Easy" },
    { name: "Longest Common Prefix", difficulty: "Easy" },
    { name: "3Sum", difficulty: "Medium" }
  ];
  
  const videos = [
    { title: "Advanced React Patterns", creator: "Frontend Masters", duration: "45 minutes" },
    { title: "Solidity for Beginners", creator: "Crypto Academy", duration: "32 minutes" },
    { title: "Web3 Development Fundamentals", creator: "Blockchain University", duration: "56 minutes" },
    { title: "Data Structures Explained", creator: "CS Hub", duration: "28 minutes" },
    { title: "System Design Interview Prep", creator: "Tech Interview Pro", duration: "64 minutes" },
    { title: "Machine Learning Basics", creator: "AI Academy", duration: "42 minutes" },
    { title: "Algorithms Masterclass", creator: "Code Experts", duration: "51 minutes" },
    { title: "Full Stack Development", creator: "Dev Simplified", duration: "37 minutes" },
    { title: "Cloud Computing Essentials", creator: "Cloud Academy", duration: "49 minutes" },
    { title: "Mobile App Development", creator: "App Builders", duration: "40 minutes" }
  ];
  
  const courses = [
    { title: "Blockchain Fundamentals", provider: "Coursera", modules: 8 },
    { title: "Machine Learning Basics", provider: "edX", modules: 6 },
    { title: "Frontend Masters: Complete Path", provider: "Frontend Masters", modules: 12 },
    { title: "Algorithm Design & Analysis", provider: "Udemy", modules: 10 },
    { title: "Cloud Computing Architecture", provider: "AWS Training", modules: 7 },
    { title: "Cybersecurity Essentials", provider: "Cybrary", modules: 9 },
    { title: "Data Science with Python", provider: "DataCamp", modules: 11 },
    { title: "React Native Development", provider: "React University", modules: 8 },
    { title: "DevOps Engineering", provider: "Linux Academy", modules: 10 },
    { title: "Artificial Intelligence Ethics", provider: "MIT OpenCourseWare", modules: 6 }
  ];
  
  // Get current date and create June 1st, 2025
  const currentDate = new Date();
  const startDate = new Date(2025, 5, 1); // June 1st, 2025
  
  // Create "today" in 2025 with same month/day as current date
  const today = new Date(2025, currentDate.getMonth(), currentDate.getDate());
  
  // Calculate days between June 1st, 2025 and today in 2025
  const daysSinceStart = Math.max(0, Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  
  // Activity types with their weights
  const activityTypes = [
    { type: "leetcode", weight: 35 },
    { type: "video", weight: 35 },
    { type: "course", weight: 30 }
  ];
  
  // Calculate total weight
  const totalWeight = activityTypes.reduce((sum, type) => sum + type.weight, 0);
  
  for (let i = 0; i < activityCount; i++) {
    // Weighted random selection of activity type
    let rand = Math.floor(Math.random() * totalWeight);
    let activityType = "leetcode";
    
    let sum = 0;
    for (const type of activityTypes) {
      sum += type.weight;
      if (rand < sum) {
        activityType = type.type;
        break;
      }
    }
    
    // Generate random date between June 1st, 2025 and today (in 2025)
    const daysAgo = Math.floor(Math.random() * (daysSinceStart + 1));
    const date = new Date(2025, 5, 1);
    date.setDate(date.getDate() + daysAgo);
    
    // Set current time of day
    date.setHours(currentDate.getHours());
    date.setMinutes(currentDate.getMinutes());
    
    // Generate tokens earned (between 5-50, biased towards lower values)
    // Using a square root distribution to bias towards lower values
    const tokensEarned = Math.floor(5 + Math.sqrt(Math.random()) * 45);
    
    const activity = {
      id: `act-${i}-${user.address.substring(0, 6)}-${Date.now()}`,
      userId: user.address,
      type: activityType,
      title: "Default Activity Title",
      description: "Default activity description",
      date: date.toISOString(),
      tokensEarned,
      details: {}
    };
    
    // Set title, description and details based on activity type
    switch(activityType) {
      case 'leetcode':
        const problem = leetcodeProblems[Math.floor(Math.random() * leetcodeProblems.length)];
        activity.title = `Solved '${problem.name}' Problem`;
        activity.description = `Completed a LeetCode ${problem.difficulty.toLowerCase()} problem`;
        activity.details = {
          difficulty: problem.difficulty,
          platform: 'LeetCode',
          problemId: `LC${1000 + Math.floor(Math.random() * 9000)}`
        };
        break;
      case 'video':
        const video = videos[Math.floor(Math.random() * videos.length)];
        activity.title = `Watched '${video.title}'`;
        activity.description = `Completed educational video by ${video.creator}`;
        activity.details = {
          duration: video.duration,
          creator: video.creator,
          category: ['Web Development', 'Blockchain', 'AI', 'Data Science', 'System Design'][Math.floor(Math.random() * 5)]
        };
        break;
      case 'course':
        const course = courses[Math.floor(Math.random() * courses.length)];
        const moduleNumber = Math.floor(Math.random() * course.modules) + 1;
        activity.title = `Completed Module ${moduleNumber} of '${course.title}'`;
        activity.description = `Finished module ${moduleNumber}/${course.modules} on ${course.provider}`;
        activity.details = {
          progress: `${Math.floor((moduleNumber / course.modules) * 100)}%`,
          provider: course.provider,
          moduleNumber,
          totalModules: course.modules
        };
        break;
      default:
        activity.title = `Unknown Activity`;
        activity.description = `Activity details not available`;
        break;
    }
    
    activities.push(activity);
  }
  
  // Sort by date (newest first)
  return activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

// Function to generate and store user details for the top 20 leaderboard users
export const generateAndStoreUserDetails = async (): Promise<void> => {
  try {
    console.log("Generating and storing user details for top 20 leaderboard users...");
    
    // Get top 20 leaderboard entries
    const leaderboardEntries = await getLeaderboardFromFirestore(20);
    
    // Process each entry
    for (const user of leaderboardEntries) {
      // Check if user details already exist
      const q = query(userDetailsCollection, where("userId", "==", user.address));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Generate activities for this user
        const activities = generateDiverseActivities(user);
        
        // Activities are already sorted by date (newest first) in generateDiverseActivities
        
        // Store in Firestore
        await addDoc(userDetailsCollection, {
          userId: user.address,
          activities: activities,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        
        console.log(`Generated and stored user details for ${user.username || user.address}`);
      } else {
        // User details exist, check if we need to update the activities sorting
        const docData = querySnapshot.docs[0];
        const data = docData.data();
        
        if (data.activities && Array.isArray(data.activities)) {
          // Sort the existing activities by date (newest first)
          const sortedActivities = [...data.activities].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          
          // Update the document with sorted activities
          await setDoc(doc(userDetailsCollection, docData.id), {
            ...data,
            activities: sortedActivities,
            updatedAt: new Date().toISOString()
          });
          
          console.log(`Updated activity sorting for ${user.username || user.address}`);
        } else {
          console.log(`User details already exist for ${user.username || user.address}`);
        }
      }
    }
    
    console.log("User details generation complete.");
  } catch (error) {
    console.error("Error generating and storing user details:", error);
  }
};

// Function to generate a single random leaderboard entry
export const generateRandomLeaderboardEntry = (): LeaderboardEntry => {
  // First, determine the number of tasks completed (more varied distribution)
  const tasksCompleted = Math.floor(Math.random() * 150) + 5;
  
  // Calculate tokens based on tasks with some randomization
  // On average, each task gives 1-3 tokens, with some variation
  const baseTokens = tasksCompleted * (1 + Math.random() * 2);
  const tokens = Math.floor(baseTokens * (0.8 + Math.random() * 0.4) * 10) / 10; // Add some variance and round to 1 decimal
  
  const xp = Math.floor(tokens * 20 + Math.random() * 1000); // XP is roughly based on tokens
  const level = calculateLevel(xp);
  const address = generateSolanaAddress();
  const username = `user_${address.substring(0, 4)}..${address.substring(address.length - 4)}`;
  
  return {
    address: address,
    username: username,
    avatarUrl: generateAvatarUrl(address),
    level: level,
    tokensEarned: tokens,
    insightValue: calculateInsightValue(tokens),
    tasksCompleted,
    rank: 0, // Will be calculated later
    stage: getUserStage(level),
    activityBreakdown: {
      leetcode: Math.floor(Math.random() * 30 * (0.5 + level / 50)),
      videos: Math.floor(Math.random() * 20 * (0.5 + level / 50)),
      courses: Math.floor(Math.random() * 10 * (0.5 + level / 50)),
      contests: Math.floor(Math.random() * 5 * (0.5 + level / 50)),
      agents: Math.floor(Math.random() * 3 * (0.5 + level / 50))
    },
    joinDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(), // Random date within last 30 days
    lastActive: new Date().toISOString(),
    streak: Math.floor(Math.random() * 30) + 1,
  };
};

// Function to generate a new random user entry
const generateRandomEntry = (rank: number): LeaderboardEntry => {
  const address = generateRandomSolanaAddress();
  const firstFour = address.substring(0, 4);
  const lastFour = address.substring(address.length - 4);
  const username = `user_${firstFour}${lastFour}`;
  
  // Generate random values for the new entry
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
  
  return {
    address,
    username,
    rank,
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
    joinDate: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    streak: Math.floor(Math.random() * 7) + 1
  };
};

// Get stored leaderboard entries from Firestore
export const getLeaderboardFromFirestore = async (limitCount: number = 20): Promise<LeaderboardEntry[]> => {
  try {
    // Get only top entries with limit
    const q = query(
      leaderboardCollection, 
      orderBy('tokensEarned', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    
    querySnapshot.forEach(doc => {
      const data = doc.data() as LeaderboardEntry;
      entries.push({
        ...data,
        id: doc.id
      });
    });
    
    // Update ranks based on the order
    const entriesWithRanks = entries.map((entry, index) => ({
      ...entry,
      rank: index + 1
    }));
    
    return entriesWithRanks;
  } catch (error) {
    console.error('Error getting leaderboard from Firestore:', error);
    // Fallback to local storage if Firestore fails
    return getStoredLeaderboard();
  }
};

// Store leaderboard entries in Firestore
export const storeLeaderboardInFirestore = async (entries: LeaderboardEntry[]): Promise<boolean> => {
  try {
    // Store only top 20 entries in Firestore
    const limitedEntries = entries.slice(0, 20);
    
    // Add each entry to Firestore
    for (const entry of limitedEntries) {
      // If entry has an id, update it, otherwise add a new document
      if (entry.id) {
        await setDoc(doc(leaderboardCollection, entry.id), entry);
      } else {
        await addDoc(leaderboardCollection, entry);
      }
    }
    
    return true;
  } catch (error) {
    console.error('Error storing leaderboard in Firestore:', error);
    return false;
  }
};

// Get stored leaderboard entries or generate new ones
const getStoredLeaderboard = (): LeaderboardEntry[] => {
  try {
    const storedEntries = localStorage.getItem(LEADERBOARD_ENTRIES_KEY);
    if (storedEntries) {
      return JSON.parse(storedEntries);
    }
  } catch (error) {
    console.error("Error retrieving stored leaderboard:", error);
  }
  
  // If no stored entries or error, generate new ones
  const newEntries = generateMockLeaderboard();
  storeLeaderboard(newEntries);
  return newEntries;
};

// Store leaderboard entries in localStorage
const storeLeaderboard = (entries: LeaderboardEntry[]): void => {
  try {
    localStorage.setItem(LEADERBOARD_ENTRIES_KEY, JSON.stringify(entries));
  } catch (error) {
    console.error("Error storing leaderboard:", error);
  }
};

// Check if enough time has passed since last entry addition
const shouldAddNewEntries = (): boolean => {
  // Always return false to prevent adding new entries
  return false;
};

// Check and add new entries if enough time has passed
export const checkAndAddNewEntries = async (currentLeaderboard: LeaderboardEntry[] = []): Promise<LeaderboardEntry[]> => {
  try {
    // Get the stored leaderboard or use the provided one
    let leaderboard = currentLeaderboard.length > 0 ? currentLeaderboard : getStoredLeaderboard();
    
    // No longer adding new entries automatically
    // Just return the existing leaderboard
    return leaderboard;
  } catch (error) {
    console.error("Error checking leaderboard entries:", error);
    throw error;
  }
};

// Initialize the service when the app starts
export const initializeLeaderboardService = async (): Promise<void> => {
  try {
    // Only check if we have entries in Firestore
    const firestoreEntries = await getLeaderboardFromFirestore();
    
    if (firestoreEntries.length > 0) {
      // If we have entries in Firestore, update local storage
      storeLeaderboard(firestoreEntries);
    } else {
      // If no entries in Firestore, log a warning but don't generate mock data
      console.log("No entries found in Firestore, leaderboard may be empty");
    }
    
    // Set up initial last addition time if not present
    if (!localStorage.getItem(LAST_ENTRY_ADDITION_KEY)) {
      localStorage.setItem(LAST_ENTRY_ADDITION_KEY, Date.now().toString());
    }
  } catch (error) {
    console.error("Error initializing leaderboard service:", error);
    
    // As a last resort fallback, check local storage
    const storedEntries = localStorage.getItem(LEADERBOARD_ENTRIES_KEY);
    if (!storedEntries) {
      // No longer generating mock data as fallback
      console.log("No leaderboard entries found in localStorage or Firestore");
    }
  }
};

// Get leaderboard entries - now with Firestore support only
export const getLeaderboardEntries = async (limitCount: number = 20): Promise<LeaderboardEntry[]> => {
  try {
    // Only get entries from Firestore
    const firestoreEntries = await getLeaderboardFromFirestore(limitCount);
    
    // Return whatever we found, even if empty
    return firestoreEntries;
  } catch (error) {
    console.error("Error getting leaderboard entries:", error);
    
    // Only fallback to local storage if Firestore fails
    const storedEntries = getStoredLeaderboard();
    
    // If we have stored entries, return them
    if (storedEntries && storedEntries.length > 0) {
      return storedEntries;
    }
    
    // Otherwise return empty array
    return [];
  }
}; 
