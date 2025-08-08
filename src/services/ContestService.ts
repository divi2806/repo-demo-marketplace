import { getFirestore, collection, addDoc, getDocs, doc, getDoc, updateDoc, arrayUnion, query, where, setDoc, deleteDoc, limit } from 'firebase/firestore';
import firebaseService from "./firebase";
import { mockContests } from "@/lib/mockContests";

// Get the db instance from the imported service
const db = firebaseService.db;

// Collections
const contestsCollection = collection(db, 'contests');
const contestEntriesCollection = collection(db, 'contestEntries');
const quizLeaderboardCollection = collection(db, 'quizLeaderboard');

export interface Judge {
  name: string;
  avatar: string;
  role: string;
}

export interface Contest {
  id: string;
  title: string;
  description: string;
  category: string;
  entryFee: number;
  prizePool: number;
  participants: number;
  endDate: string;
  featured: boolean;
  difficulty?: string;
  sponsorId?: string; // ID of the sponsor who created the contest
  instructions?: string; // Detailed instructions for the contest
  requirements?: string; // Requirements for the contest
  winners?: string[]; // Array of winner wallet addresses
  judges?: Judge[]; // Array of contest judges
  contestType?: "coding" | "video" | "other"; // Type of contest
  theme?: string; // Theme for coding/video contests
}

export interface ContestEntry {
  id?: string;
  contestId: string;
  userId: string;
  entryTimestamp: string;
  transactionHash: string;
}

// Get all contests
export const getContests = async (): Promise<Contest[]> => {
  try {
    const querySnapshot = await getDocs(contestsCollection);
    const contests: Contest[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      // Handle judges data format more carefully
      let judgesData = [];
      
      // Process judges data
      if (data.judges) {
        if (Array.isArray(data.judges)) {
          console.log(`Contest ${doc.id} has judges as array:`, data.judges);
          judgesData = data.judges;
        } else if (typeof data.judges === 'string') {
          try {
            console.log(`Contest ${doc.id} has judges as string, attempting to parse:`, data.judges);
            judgesData = JSON.parse(data.judges);
            // Ensure the parsed result is an array
            if (!Array.isArray(judgesData)) {
              judgesData = [judgesData].filter(Boolean);
            }
          } catch (e) {
            console.error(`Failed to parse judges string for contest ${doc.id}:`, e);
            judgesData = [];
          }
        } else {
          // If it's an object but not an array, convert to array
          console.log(`Contest ${doc.id} has judges as non-array object:`, data.judges);
          judgesData = [data.judges].filter(Boolean);
        }
      } else {
        console.log(`Contest ${doc.id} has no judges data`);
      }
      
      // Create contest object with processed judges
      const contest = { 
        id: doc.id, 
        ...data,
        judges: judgesData
      } as Contest;
      
      console.log(`Processed contest ${doc.id} with judges:`, contest.judges);
      contests.push(contest);
    });
    
    console.log(`Retrieved ${contests.length} contests from Firestore`);
    
    // If no contests found, initialize with mock data and fetch again
    if (contests.length === 0) {
      console.log("No contests found, initializing with mock data...");
      await initializeContestsFromMockData();
      return getContests(); // Call recursively after initialization
    }
    
    return contests;
  } catch (error) {
    console.error('Error getting contests:', error);
    // On error, return mock contests as fallback
    console.log("Returning mock contests as fallback");
    return mockContests as Contest[];
  }
};

// Add a single contest with a specific ID
export const addContest = async (id: string, contestData: Omit<Contest, 'id'>): Promise<boolean> => {
  try {
    const contestRef = doc(db, 'contests', id);
    
    // Ensure judges is an array if it exists
    const dataToSave = {
      ...contestData,
      judges: Array.isArray(contestData.judges) ? contestData.judges : []
    };
    
    console.log(`Adding contest with ID: ${id}, judges:`, dataToSave.judges);
    await setDoc(contestRef, dataToSave);
    console.log(`Added contest with ID: ${id}`);
    return true;
  } catch (error) {
    console.error('Error adding contest:', error);
    return false;
  }
};

// Initialize contests from mock data
export const initializeContestsFromMockData = async (): Promise<boolean> => {
  try {
    console.log("Initializing contests from mock data...");
    
    // Use Promise.all to add all contests in parallel
    await Promise.all(mockContests.map(async (contest) => {
      const { id, ...contestData } = contest;
      await addContest(id, contestData);
    }));
    
    console.log("Successfully initialized contests from mock data");
    return true;
  } catch (error) {
    console.error('Error initializing contests from mock data:', error);
    return false;
  }
};

// Save a user's entry in a contest
export const saveContestEntry = async (entry: ContestEntry): Promise<boolean> => {
  try {
    // Add entry to contestEntries collection
    await addDoc(contestEntriesCollection, {
      ...entry,
      entryTimestamp: entry.entryTimestamp || new Date().toISOString()
    });
    
    // Increment participants count in the contest document
    const contestDoc = doc(contestsCollection, entry.contestId);
    const contestSnapshot = await getDoc(contestDoc);
    
    if (contestSnapshot.exists()) {
      const contestData = contestSnapshot.data();
      await updateDoc(contestDoc, {
        participants: (contestData?.participants || 0) + 1,
        participants_list: arrayUnion(entry.userId)
      });
    }
    
    return true;
  } catch (error) {
    console.error('Error saving contest entry:', error);
    return false;
  }
};

// Check if user has already entered a contest
export const hasUserEnteredContest = async (userId: string, contestId: string): Promise<boolean> => {
  try {
    const q = query(
      contestEntriesCollection,
      where('userId', '==', userId),
      where('contestId', '==', contestId)
    );
    
    const querySnapshot = await getDocs(q);
    
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking if user entered contest:', error);
    return false;
  }
};

// Get user's score for a specific contest from the leaderboard
export const getUserContestScore = async (userId: string, contestId: string): Promise<number | null> => {
  try {
    // Query the quizLeaderboard collection for the user's entry in this contest
    const q = query(
      quizLeaderboardCollection,
      where('userId', '==', userId),
      where('contestId', '==', contestId),
      limit(1)
    );
    
    const querySnapshot = await getDocs(q);
    
    // If no entry found, return null
    if (querySnapshot.empty) {
      return null;
    }
    
    // Get the score from the first entry
    const leaderboardEntry = querySnapshot.docs[0].data();
    return leaderboardEntry.score as number;
  } catch (error) {
    console.error('Error getting user contest score:', error);
    return null;
  }
};

// Get contests created by a specific sponsor
export const getSponsorContests = async (sponsorId: string): Promise<Contest[]> => {
  try {
    const q = query(
      contestsCollection,
      where('sponsorId', '==', sponsorId)
    );
    
    const querySnapshot = await getDocs(q);
    const contests: Contest[] = [];
    
    querySnapshot.forEach((doc) => {
      contests.push({ id: doc.id, ...doc.data() } as Contest);
    });
    
    return contests;
  } catch (error) {
    console.error('Error getting sponsor contests:', error);
    return [];
  }
};

// Create a new contest with sponsor info
export const createContest = async (
  contestData: Omit<Contest, 'id' | 'participants'>,
  sponsorId: string
): Promise<string | null> => {
  try {
    // Generate a unique ID
    const contestId = `contest_${Date.now()}_${sponsorId.substring(0, 8)}`;
    
    // Process judges data to ensure proper format
    let processedJudges = [];
    
    console.log("Input judges data for contest creation:", contestData.judges);
    console.log("Type of judges data:", typeof contestData.judges);
    console.log("Is judges an array?", Array.isArray(contestData.judges));
    
    if (contestData.judges) {
      if (Array.isArray(contestData.judges)) {
        // Filter out empty judge entries and ensure required fields
        processedJudges = contestData.judges
          .filter(judge => judge && typeof judge === 'object' && judge.name)
          .map(judge => ({
            name: judge.name || "Judge",
            avatar: judge.avatar || `https://api.dicebear.com/6.x/avataaars/svg?seed=${judge.name.replace(/\s+/g, '')}`,
            role: judge.role || "Contest Judge"
          }));
      } else if (typeof contestData.judges === 'string') {
        try {
          const parsedJudges = JSON.parse(contestData.judges);
          if (Array.isArray(parsedJudges)) {
            processedJudges = parsedJudges.map(judge => ({
              name: judge.name || "Judge",
              avatar: judge.avatar || `https://api.dicebear.com/6.x/avataaars/svg?seed=judge${Math.random()}`,
              role: judge.role || "Contest Judge"
            }));
          } else if (parsedJudges && typeof parsedJudges === 'object') {
            processedJudges = [{
              name: parsedJudges.name || "Judge",
              avatar: parsedJudges.avatar || `https://api.dicebear.com/6.x/avataaars/svg?seed=judge${Math.random()}`,
              role: parsedJudges.role || "Contest Judge"
            }];
          }
        } catch (e) {
          console.error("Error parsing judges string:", e);
          // Create a default judge if parsing failed
          processedJudges = [{
            name: "Default Judge",
            avatar: `https://api.dicebear.com/6.x/avataaars/svg?seed=default`,
            role: "Contest Judge"
          }];
        }
      } else if (contestData.judges && typeof contestData.judges === 'object') {
        // Single judge object case
        const judgeData = contestData.judges as any;
        processedJudges = [{
          name: judgeData.name || "Judge",
          avatar: judgeData.avatar || `https://api.dicebear.com/6.x/avataaars/svg?seed=judge${Math.random()}`,
          role: judgeData.role || "Contest Judge"
        }];
      }
    }
    
    console.log("Processed judges for contest creation:", processedJudges);
    
    // Add sponsor ID and initialize participants to 0
    const fullContestData = {
      ...contestData,
      sponsorId,
      participants: 0,
      judges: processedJudges // Explicitly set judges with processed data
    };
    
    console.log("Contest data being saved to Firebase:", fullContestData);
    console.log("Type of judges in contestData:", typeof fullContestData.judges);
    console.log("Is judges an array?", Array.isArray(fullContestData.judges));
    
    // Add to Firestore
    await addContest(contestId, fullContestData);
    
    return contestId;
  } catch (error) {
    console.error('Error creating contest:', error);
    return null;
  }
};

// Delete a contest
export const deleteContest = async (contestId: string, sponsorId: string): Promise<boolean> => {
  try {
    // First, verify this contest belongs to the sponsor
    const contestDoc = doc(db, 'contests', contestId);
    const contestSnapshot = await getDoc(contestDoc);
    
    if (!contestSnapshot.exists()) {
      console.error('Contest not found');
      return false;
    }
    
    const contestData = contestSnapshot.data();
    if (contestData.sponsorId !== sponsorId) {
      console.error('Unauthorized: Contest does not belong to this sponsor');
      return false;
    }
    
    // Delete the contest document
    await deleteDoc(contestDoc);
    
    // Also delete any entries for this contest
    const entriesQuery = query(
      contestEntriesCollection,
      where('contestId', '==', contestId)
    );
    
    const entriesSnapshot = await getDocs(entriesQuery);
    const deletePromises = entriesSnapshot.docs.map(doc => deleteDoc(doc.ref));
    
    await Promise.all(deletePromises);
    
    return true;
  } catch (error) {
    console.error('Error deleting contest:', error);
    return false;
  }
};

// Update a contest
export const updateContest = async (
  contestId: string, 
  updatedData: Partial<Contest>, 
  sponsorId: string
): Promise<boolean> => {
  try {
    // First, verify this contest belongs to the sponsor
    const contestDoc = doc(db, 'contests', contestId);
    const contestSnapshot = await getDoc(contestDoc);
    
    if (!contestSnapshot.exists()) {
      console.error('Contest not found');
      return false;
    }
    
    const contestData = contestSnapshot.data();
    if (contestData.sponsorId !== sponsorId) {
      console.error('Unauthorized: Contest does not belong to this sponsor');
      return false;
    }
    
    // Process judges data if provided
    let processedUpdatedData = { ...updatedData };
    
    if (updatedData.judges && Array.isArray(updatedData.judges)) {
      const processedJudges = updatedData.judges
        .filter(judge => judge.name.trim() !== '')
        .map(judge => ({
          name: judge.name,
          avatar: judge.avatar || `https://api.dicebear.com/6.x/avataaars/svg?seed=${judge.name.replace(/\s+/g, '')}`,
          role: judge.role || "Judge"
        }));
      
      processedUpdatedData.judges = processedJudges;
    }
    
    // Prevent updating certain fields that should not be changed
    const { prizePool, entryFee, sponsorId: _, id: __, participants, ...safeUpdateData } = processedUpdatedData;
    
    // Update the contest document
    await updateDoc(contestDoc, safeUpdateData);
    
    console.log('Contest updated successfully');
    return true;
  } catch (error) {
    console.error('Error updating contest:', error);
    return false;
  }
};

// Get a specific contest by ID
export const getContestById = async (contestId: string): Promise<Contest | null> => {
  try {
    const contestDoc = doc(contestsCollection, contestId);
    const contestSnapshot = await getDoc(contestDoc);
    
    if (contestSnapshot.exists()) {
      const data = contestSnapshot.data();
      return { id: contestSnapshot.id, ...data } as Contest;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting contest by ID:', error);
    return null;
  }
};

// Utility function to clean up expired contests (can be called periodically)
export const cleanupExpiredContests = async (): Promise<{ removed: number; errors: string[] }> => {
  try {
    console.log("Starting cleanup of expired contests...");
    
    const contests = await getContests();
    const currentDate = new Date();
    const expiredContests = contests.filter(contest => {
      const endDate = new Date(contest.endDate);
      return endDate <= currentDate;
    });
    
    console.log(`Found ${expiredContests.length} expired contests to remove`);
    
    const errors: string[] = [];
    let removedCount = 0;
    
    // Remove expired contests
    await Promise.all(expiredContests.map(async (contest) => {
      try {
        const contestDoc = doc(contestsCollection, contest.id);
        await deleteDoc(contestDoc);
        console.log(`Removed expired contest: ${contest.title} (ended: ${contest.endDate})`);
        removedCount++;
      } catch (error) {
        const errorMsg = `Failed to remove contest ${contest.id}: ${error}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }));
    
    console.log(`Cleanup completed. Removed ${removedCount} expired contests with ${errors.length} errors`);
    
    return {
      removed: removedCount,
      errors
    };
  } catch (error) {
    console.error('Error during expired contests cleanup:', error);
    return {
      removed: 0,
      errors: [`Cleanup failed: ${error}`]
    };
  }
};

// Get only active (non-expired) contests
export const getActiveContests = async (): Promise<Contest[]> => {
  try {
    const allContests = await getContests();
    const currentDate = new Date();
    
    return allContests.filter(contest => {
      const endDate = new Date(contest.endDate);
      return endDate > currentDate;
    });
  } catch (error) {
    console.error('Error getting active contests:', error);
    return [];
  }
};

export default {
  getContests,
  getContestById,
  saveContestEntry,
  hasUserEnteredContest,
  getUserContestScore,
  initializeContestsFromMockData,
  addContest,
  getSponsorContests,
  createContest,
  deleteContest,
  updateContest,
  cleanupExpiredContests,
  getActiveContests
};