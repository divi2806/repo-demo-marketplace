import firebaseService from './firebase';
import { collection, addDoc, getDocs, getDoc, doc, query, where, updateDoc, writeBatch, setDoc, CollectionReference, Query, DocumentData } from 'firebase/firestore';
import { StoreItem, RedeemItem } from '@/types/store';
import { mockStoreItems } from '../lib/mockStoreItems';
import { mockRedeemItems } from '../lib/mockRedeemItems';
import { saveUserActivity, saveUserTransaction } from './firebase';
import { generateBadge, generateMysteryBoxReward, generateThemedAvatar } from '@/lib/diceBearUtils';
import { User } from '@/types';

const STORE_ITEMS_COLLECTION = 'storeItems';
const REDEEM_ITEMS_COLLECTION = 'redeemItems';
const USER_INVENTORY_COLLECTION = 'userInventory';
const { db } = firebaseService;

// Get all store items
export const getAllStoreItems = async () => {
  try {
    // First check if we've already initialized the store
    const initialized = localStorage.getItem('store_initialized');
    
    // If not initialized, seed the store with mock data
    if (!initialized) {
      console.log('First time loading store, seeding with mock data');
      await seedStoreItems();
      localStorage.setItem('store_initialized', 'true');
    }
    
    // Now fetch from Firestore
    const storeItemsCollection = collection(db, STORE_ITEMS_COLLECTION);
    const storeItemsSnapshot = await getDocs(storeItemsCollection);
    
    // If still no items in Firestore (something went wrong with seeding)
    if (storeItemsSnapshot.empty) {
      console.log('No store items found in Firestore, forcing reseed');
      await forceReseedStoreItems();
      
      // Try fetching again
      const refreshedSnapshot = await getDocs(storeItemsCollection);
      if (refreshedSnapshot.empty) {
        console.log('Reseeding failed, using mock data directly');
        return mockStoreItems;
      }
      
      // Return items from refreshed Firestore
      const refreshedItems = refreshedSnapshot.docs.map(doc => {
        return { id: doc.id, ...doc.data() } as StoreItem;
      });
      
      // Save refreshed items in localStorage as backup
      try {
        localStorage.setItem('store_items_cache', JSON.stringify(refreshedItems));
      } catch (e) {
        console.warn('Could not cache store items in localStorage', e);
      }
      
      return refreshedItems;
    }
    
    // Return items from Firestore
    const items = storeItemsSnapshot.docs.map(doc => {
      return { id: doc.id, ...doc.data() } as StoreItem;
    });
    
    // Save items in localStorage as backup
    try {
      localStorage.setItem('store_items_cache', JSON.stringify(items));
    } catch (e) {
      console.warn('Could not cache store items in localStorage', e);
    }
    
    return items;
  } catch (error) {
    console.error('Error getting store items:', error);
    
    // Try to get items from localStorage cache first
    try {
      const cachedItems = localStorage.getItem('store_items_cache');
      if (cachedItems) {
        return JSON.parse(cachedItems) as StoreItem[];
      }
    } catch (e) {
      console.warn('Could not retrieve cached store items', e);
    }
    
    // Fall back to mock data if everything else fails
    return mockStoreItems;
  }
};

// Get all redeem items
export const getAllRedeemItems = async () => {
  try {
    // First check if we've already initialized the redeem items
    const initialized = localStorage.getItem('redeem_initialized');
    
    // If not initialized, seed with mock data
    if (!initialized) {
      console.log('First time loading redeem items, seeding with mock data');
      await seedRedeemItems();
      localStorage.setItem('redeem_initialized', 'true');
    }
    
    // Now fetch from Firestore
    const redeemItemsCollection = collection(db, REDEEM_ITEMS_COLLECTION);
    const redeemItemsSnapshot = await getDocs(redeemItemsCollection);
    
    // If still no items in Firestore (something went wrong with seeding)
    if (redeemItemsSnapshot.empty) {
      console.log('No redeem items found in Firestore, using mock data directly');
      // Filter out gift cards from mock data
      return mockRedeemItems.filter(item => item.category !== "Gift Cards");
    }
    
    // Return items from Firestore, filtering out gift cards
    const items = redeemItemsSnapshot.docs.map(doc => {
      return { id: doc.id, ...doc.data() } as RedeemItem;
    });
    
    return items.filter(item => item.category !== "Gift Cards");
  } catch (error) {
    console.error('Error getting redeem items:', error);
    // Always fall back to mock data if there's an error, but filter out gift cards
    return mockRedeemItems.filter(item => item.category !== "Gift Cards");
  }
};

// Get store items by category
export const getStoreItemsByCategory = async (category: string) => {
  try {
    const storeItemsCollection = collection(db, STORE_ITEMS_COLLECTION);
    const q = query(storeItemsCollection, where('category', '==', category));
    const storeItemsSnapshot = await getDocs(q);
    
    return storeItemsSnapshot.docs.map(doc => {
      return { id: doc.id, ...doc.data() } as StoreItem;
    });
  } catch (error) {
    console.error('Error getting store items by category:', error);
    return mockStoreItems.filter(item => item.category === category); // Fallback to filtered mock data
  }
};

// Get redeem items by category
export const getRedeemItemsByCategory = async (category: string) => {
  try {
    // If requesting gift cards category, return empty array
    if (category === "Gift Cards") {
      return [];
    }
    
    const redeemItemsCollection = collection(db, REDEEM_ITEMS_COLLECTION);
    const q = query(redeemItemsCollection, where('category', '==', category));
    const redeemItemsSnapshot = await getDocs(q);
    
    return redeemItemsSnapshot.docs.map(doc => {
      return { id: doc.id, ...doc.data() } as RedeemItem;
    });
  } catch (error) {
    console.error('Error getting redeem items by category:', error);
    // If requesting gift cards category, return empty array
    if (category === "Gift Cards") {
      return [];
    }
    return mockRedeemItems.filter(item => item.category === category); // Fallback to filtered mock data
  }
};

// Purchase a store item
export const purchaseStoreItem = async (itemId: string, userId: string) => {
  try {
    // First check if the item exists in Firestore
    const storeItemRef = doc(db, STORE_ITEMS_COLLECTION, itemId);
    let storeItem: StoreItem;
    
    try {
      const storeItemSnap = await getDoc(storeItemRef);
      
      if (!storeItemSnap.exists()) {
        // If not in Firestore, check mock data
        console.log('Item not found in Firestore, checking mock data');
        const mockItem = mockStoreItems.find(item => item.id === itemId);
        
        if (!mockItem) {
          throw new Error('Store item not found');
        }
        
        // Use the mock item and save it to Firestore for future use
        storeItem = { ...mockItem };
        try {
          await setDoc(storeItemRef, { 
            ...mockItem,
            purchasedBy: [userId]
          });
          console.log('Created item in Firestore from mock data');
        } catch (firestoreError) {
          console.warn('Could not save to Firestore, using mock data only', firestoreError);
          // Continue with mock data even if Firestore save fails
        }
      } else {
        // Item exists in Firestore, use it
        storeItem = { id: storeItemSnap.id, ...storeItemSnap.data() } as StoreItem;
        
        // Update the store item with the user's purchase
        const purchasedBy = storeItem.purchasedBy || [];
        if (!purchasedBy.includes(userId)) {
          purchasedBy.push(userId);
          
          try {
            await updateDoc(storeItemRef, { purchasedBy });
          } catch (updateError) {
            console.warn('Could not update Firestore, continuing with local data', updateError);
            // Continue with local data even if Firestore update fails
          }
        }
      }
    } catch (firestoreError) {
      console.warn('Firestore access failed, falling back to mock data', firestoreError);
      // If Firestore access fails completely, use mock data
      const mockItem = mockStoreItems.find(item => item.id === itemId);
      if (!mockItem) {
        throw new Error('Store item not found');
      }
      storeItem = { ...mockItem };
    }
    
    // Track purchase in local storage as backup
    try {
      const purchasedItems = JSON.parse(localStorage.getItem('purchased_items') || '[]');
      if (!purchasedItems.includes(itemId)) {
        purchasedItems.push(itemId);
        localStorage.setItem('purchased_items', JSON.stringify(purchasedItems));
      }
    } catch (localStorageError) {
      console.warn('Could not update localStorage', localStorageError);
    }
    
    // Add the item to the user's inventory
    let inventoryData = {
      userId,
      storeItems: [] as string[],
      redeemItems: [] as string[],
      activeXpBoosts: [] as {
        itemId: string;
        multiplier: number;
        expiresAt: string;
      }[],
      badges: [] as {
        id: string;
        name: string;
        imageUrl: string;
        rarity: string;
        isActive: boolean;
        dateAcquired: string;
      }[],
      avatars: [] as {
        id: string;
        name: string;
        imageUrl: string;
        rarity: string;
        isActive: boolean;
        dateAcquired: string;
      }[],
      mysteryBoxes: [] as {
        id: string;
        rarity: string;
        dateAcquired: string;
        isOpened: boolean;
      }[]
    };
    
    try {
      const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
      const userInventorySnap = await getDoc(userInventoryRef);
      
      if (userInventorySnap.exists()) {
        const userData = userInventorySnap.data();
        Object.assign(inventoryData, userData);
      }
    } catch (inventoryError) {
      console.warn('Could not fetch user inventory from Firestore', inventoryError);
      // Try to get from localStorage if Firestore fails
      try {
        const localInventory = localStorage.getItem(`inventory_${userId}`);
        if (localInventory) {
          inventoryData = JSON.parse(localInventory);
        }
      } catch (localStorageError) {
        console.warn('Could not get inventory from localStorage', localStorageError);
      }
    }
    
    // Update the appropriate inventory section based on item type
    switch (storeItem.effects.type) {
      case 'xp_boost':
        // Calculate expiration time based on duration in hours
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + (storeItem.effects.duration || 0));
        
        inventoryData.activeXpBoosts.push({
          itemId: storeItem.id,
          multiplier: storeItem.effects.value || 1,
          expiresAt: expiresAt.toISOString()
        });
        break;
      case 'badge':
        if (!inventoryData.badges.some(badge => badge.id === storeItem.id)) {
          inventoryData.badges.push({
            id: storeItem.id,
            name: storeItem.name,
            imageUrl: storeItem.effects.imageUrl || generateBadge(storeItem.name, 'icons', storeItem.effects.rarity),
            rarity: storeItem.effects.rarity || 'common',
            isActive: false,
            dateAcquired: new Date().toISOString()
          });
        }
        break;
      case 'avatar':
        if (!inventoryData.avatars.some(avatar => avatar.id === storeItem.id)) {
          inventoryData.avatars.push({
            id: storeItem.id,
            name: storeItem.name,
            imageUrl: storeItem.effects.imageUrl || generateThemedAvatar(storeItem.name.toLowerCase()),
            rarity: storeItem.effects.rarity || 'common',
            isActive: false,
            dateAcquired: new Date().toISOString()
          });
        }
        break;
      case 'mystery':
        // For mystery boxes, add it to the mystery boxes collection
        inventoryData.mysteryBoxes.push({
          id: storeItem.id,
          rarity: storeItem.effects.rarity || 'common',
          dateAcquired: new Date().toISOString(),
          isOpened: false
        });
        break;
    }
    
    // Save inventory to both Firestore and localStorage for redundancy
    try {
      const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
      await setDoc(userInventoryRef, inventoryData, { merge: true });
    } catch (saveError) {
      console.warn('Could not save inventory to Firestore', saveError);
    }
    
    // Always save to localStorage as backup
    try {
      localStorage.setItem(`inventory_${userId}`, JSON.stringify(inventoryData));
    } catch (localStorageError) {
      console.warn('Could not save inventory to localStorage', localStorageError);
    }
    
    // Try to save user activity and transaction
    try {
      await saveUserActivity({
        id: `store-${Date.now()}`,
        userId,
        type: 'store',
        title: `Purchased ${storeItem.name}`,
        description: `You purchased ${storeItem.name} for ${storeItem.price} $LOKA tokens.`,
        date: new Date().toISOString(),
        tokensEarned: -storeItem.price,
        details: {
          itemId: storeItem.id,
          itemType: storeItem.effects.type,
          price: storeItem.price
        }
      });
      
      await saveUserTransaction({
        id: `store-tx-${Date.now()}`,
        userId,
        type: 'spending',
        amount: storeItem.price,
        date: new Date().toISOString(),
        description: `Purchased ${storeItem.name}`,
        source: 'store'
      });
    } catch (activityError) {
      console.warn('Could not save activity/transaction', activityError);
      // Non-critical error, continue
    }
    
    return { success: true, item: storeItem };
  } catch (error) {
    console.error('Error purchasing store item:', error);
    throw error;
  }
};

// Open a mystery box
export const openMysteryBox = async (userId: string, mysteryBoxId: string) => {
  try {
    // Get the user's inventory
    const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
    const userInventorySnap = await getDoc(userInventoryRef);
    
    if (!userInventorySnap.exists()) {
      throw new Error('User inventory not found');
    }
    
    const inventoryData = userInventorySnap.data();
    
    // Find the mystery box
    const mysteryBoxIndex = inventoryData.mysteryBoxes?.findIndex(
      (box: any) => box.id === mysteryBoxId && !box.isOpened
    );
    
    if (mysteryBoxIndex === -1 || mysteryBoxIndex === undefined) {
      throw new Error('Mystery box not found or already opened');
    }
    
    const mysteryBox = inventoryData.mysteryBoxes[mysteryBoxIndex];
    
    // Generate a random reward based on the rarity
    const reward = generateMysteryBoxReward(mysteryBox.rarity);
    
    // Mark the mystery box as opened
    inventoryData.mysteryBoxes[mysteryBoxIndex].isOpened = true;
    
    // Add the reward to the user's inventory based on its type
    switch (reward.type) {
      case 'xp_boost':
        // Calculate expiration time based on duration in hours
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + (reward.duration || 0));
        
        inventoryData.activeXpBoosts = inventoryData.activeXpBoosts || [];
        inventoryData.activeXpBoosts.push({
          itemId: `mystery-reward-${Date.now()}`,
          multiplier: reward.value,
          expiresAt: expiresAt.toISOString()
        });
        break;
      
      case 'badge':
        inventoryData.badges = inventoryData.badges || [];
        inventoryData.badges.push({
          id: `mystery-reward-${Date.now()}`,
          name: reward.name,
          imageUrl: reward.imageUrl,
          rarity: reward.rarity,
          isActive: false,
          dateAcquired: new Date().toISOString()
        });
        break;
      
      case 'avatar':
        inventoryData.avatars = inventoryData.avatars || [];
        inventoryData.avatars.push({
          id: `mystery-reward-${Date.now()}`,
          name: reward.name,
          imageUrl: reward.imageUrl,
          rarity: reward.rarity,
          isActive: false,
          dateAcquired: new Date().toISOString()
        });
        break;
      
      case 'tokens':
        // Add tokens to the user's balance
        const userRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
          const userData = userSnap.data() as User;
          
          try {
            // Get the user's wallet address
            const userAddress = userData.address;
            
            if (!userAddress) {
              throw new Error('User wallet address not found');
            }
            
            // Call backend API to transfer tokens to user's wallet
            // This will use Privy for gas fees
            const BACKEND_URL = 'https://taskfi-backend-333055764507.asia-south2.run.app'; // Should be configured in an env file
            const response = await fetch(`${BACKEND_URL}/api/token/transfer`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                userAddress,
                amount: reward.value,
                source: 'mystery_box',
                boxRarity: mysteryBox.rarity
              }),
            });
            
            if (!response.ok) {
              const errorData = await response.json();
              console.error('Token transfer error:', errorData);
              // Continue even if backend transfer fails - we'll update Firestore anyway
            } else {
              const result = await response.json();
              // Store the transaction signature if available
              if (result.signature) {
                reward.txSignature = result.signature;
              }
            }
          } catch (transferError) {
            console.error('Error transferring tokens to wallet:', transferError);
            // Continue execution to at least update the database
          }
          
          // Update user's token balance in Firestore
          await updateDoc(userRef, {
            tokens: (userData.tokens || 0) + reward.value,
            tokensEarned: (userData.tokensEarned || 0) + reward.value
          });
        }
        
        // Save transaction record for tokens
        await saveUserTransaction({
          id: `mystery-reward-${Date.now()}`,
          userId,
          type: 'earning',
          amount: reward.value,
          date: new Date().toISOString(),
          description: `Mystery box reward: ${reward.value} $LOKA tokens`,
          source: 'mystery_box',
          txHash: reward.txSignature
        });
        break;
    }
    
    // Save the updated inventory
    await setDoc(userInventoryRef, inventoryData, { merge: true });
    
    // Save user activity
    await saveUserActivity({
      id: `mystery-box-${Date.now()}`,
      userId,
      type: 'store',
      title: `Opened Mystery Box`,
      description: `You opened a ${mysteryBox.rarity} mystery box and received ${reward.name}!`,
      date: new Date().toISOString(),
      tokensEarned: reward.type === 'tokens' ? reward.value : 0,
      details: {
        mysteryBoxId,
        rewardType: reward.type,
        rewardName: reward.name,
        rewardValue: reward.value,
        rewardRarity: reward.rarity,
        txSignature: reward.txSignature
      }
    });
    
    return { success: true, reward };
  } catch (error) {
    console.error('Error opening mystery box:', error);
    throw error;
  }
};

// Apply a badge to the user's profile
export const applyBadge = async (userId: string, badgeId: string) => {
  try {
    // Get the user's inventory
    const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
    const userInventorySnap = await getDoc(userInventoryRef);
    
    if (!userInventorySnap.exists()) {
      throw new Error('User inventory not found');
    }
    
    const inventoryData = userInventorySnap.data();
    
    // Find the badge
    const badges = inventoryData.badges || [];
    const badgeIndex = badges.findIndex((badge: any) => badge.id === badgeId);
    
    if (badgeIndex === -1) {
      throw new Error('Badge not found in user inventory');
    }
    
    // Reset all badges to inactive
    badges.forEach((badge: any) => {
      badge.isActive = false;
    });
    
    // Set the selected badge to active
    badges[badgeIndex].isActive = true;
    
    // Update the user's inventory
    await updateDoc(userInventoryRef, { badges });
    
    // Update the user's profile with the active badge
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      activeBadge: {
        id: badges[badgeIndex].id,
        name: badges[badgeIndex].name,
        imageUrl: badges[badgeIndex].imageUrl,
        rarity: badges[badgeIndex].rarity
      }
    });
    
    // Save user activity for badge application
    await saveUserActivity({
      id: `apply-badge-${Date.now()}`,
      userId,
      type: 'store',
      title: `Applied Badge: ${badges[badgeIndex].name}`,
      description: `You applied the ${badges[badgeIndex].name} badge to your profile.`,
      date: new Date().toISOString(),
      tokensEarned: 0,
      details: {
        badgeId: badges[badgeIndex].id,
        badgeName: badges[badgeIndex].name,
        badgeRarity: badges[badgeIndex].rarity
      }
    });
    
    return { 
      success: true, 
      badge: badges[badgeIndex],
      message: `${badges[badgeIndex].name} badge has been applied to your profile!`
    };
  } catch (error) {
    console.error('Error applying badge:', error);
    throw error;
  }
};

// Apply an avatar to the user's profile
export const applyAvatar = async (userId: string, avatarId: string) => {
  try {
    // Get the user's inventory
    const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
    const userInventorySnap = await getDoc(userInventoryRef);
    
    if (!userInventorySnap.exists()) {
      throw new Error('User inventory not found');
    }
    
    const inventoryData = userInventorySnap.data();
    
    // Find the avatar
    const avatars = inventoryData.avatars || [];
    const avatarIndex = avatars.findIndex((avatar: any) => avatar.id === avatarId);
    
    if (avatarIndex === -1) {
      throw new Error('Avatar not found in user inventory');
    }
    
    // Reset all avatars to inactive
    avatars.forEach((avatar: any) => {
      avatar.isActive = false;
    });
    
    // Set the selected avatar to active
    avatars[avatarIndex].isActive = true;
    
    // Update the user's inventory
    await updateDoc(userInventoryRef, { avatars });
    
    // Update the user's profile with the active avatar
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      avatarUrl: avatars[avatarIndex].imageUrl
    });
    
    // Save user activity for avatar application
    await saveUserActivity({
      id: `apply-avatar-${Date.now()}`,
      userId,
      type: 'store',
      title: `Changed Avatar: ${avatars[avatarIndex].name}`,
      description: `You changed your profile avatar to ${avatars[avatarIndex].name}.`,
      date: new Date().toISOString(),
      tokensEarned: 0,
      details: {
        avatarId: avatars[avatarIndex].id,
        avatarName: avatars[avatarIndex].name,
        avatarRarity: avatars[avatarIndex].rarity
      }
    });
    
    return { 
      success: true, 
      avatar: avatars[avatarIndex],
      message: `${avatars[avatarIndex].name} has been applied to your profile!`
    };
  } catch (error) {
    console.error('Error applying avatar:', error);
    throw error;
  }
};

// Redeem an item
export const redeemItem = async (itemId: string, userId: string) => {
  try {
    // First check if the item exists in Firestore
    const redeemItemRef = doc(db, REDEEM_ITEMS_COLLECTION, itemId);
    let redeemItem: RedeemItem;
    
    try {
      const redeemItemSnap = await getDoc(redeemItemRef);
      
      if (!redeemItemSnap.exists()) {
        // If not in Firestore, check mock data
        console.log('Redeem item not found in Firestore, checking mock data');
        const mockItem = mockRedeemItems.find(item => item.id === itemId);
        
        if (!mockItem) {
          throw new Error('Redeem item not found');
        }
        
        // Check if the item is a gift card and prevent redemption
        if (mockItem.category === "Gift Cards") {
          throw new Error('Gift cards are not available for redemption');
        }
        
        // Use the mock item and save it to Firestore for future use
        redeemItem = { ...mockItem };
        
        // Ensure inventory is set
        if (redeemItem.inventory === undefined) {
          redeemItem.inventory = 10;
        }
        
        // Check if the item is in stock
        if (redeemItem.inventory <= 0) {
          throw new Error('Item out of stock');
        }
        
        // Create the item in Firestore with updated inventory and user
        try {
          await setDoc(redeemItemRef, { 
            ...mockItem,
            inventory: redeemItem.inventory - 1,
            redeemedBy: [userId]
          });
          
          console.log('Created redeem item in Firestore from mock data');
        } catch (firestoreError) {
          console.warn('Could not save to Firestore, using mock data only', firestoreError);
          // Continue with mock data even if Firestore save fails
        }
      } else {
        // Item exists in Firestore, use it
        redeemItem = { id: redeemItemSnap.id, ...redeemItemSnap.data() } as RedeemItem;
        
        // Check if the item is a gift card and prevent redemption
        if (redeemItem.category === "Gift Cards") {
          throw new Error('Gift cards are not available for redemption');
        }
        
        // Check if the item is in stock
        if (redeemItem.inventory <= 0) {
          throw new Error('Item out of stock');
        }
        
        // Update the redeem item with the user's redemption and reduce inventory
        const redeemedBy = redeemItem.redeemedBy || [];
        
        // Always add the user to redeemedBy, even if they've redeemed it before
        // This allows tracking how many times an item was redeemed
        redeemedBy.push(userId);
        
        try {
          await updateDoc(redeemItemRef, { 
            redeemedBy,
            inventory: redeemItem.inventory - 1
          });
        } catch (updateError) {
          console.warn('Could not update Firestore, continuing with local data', updateError);
          // Continue with local data even if Firestore update fails
        }
      }
    } catch (firestoreError) {
      console.warn('Firestore access failed, falling back to mock data', firestoreError);
      // If Firestore access fails completely, use mock data
      const mockItem = mockRedeemItems.find(item => item.id === itemId);
      if (!mockItem) {
        throw new Error('Redeem item not found');
      }
      
      // Check if the item is a gift card and prevent redemption
      if (mockItem.category === "Gift Cards") {
        throw new Error('Gift cards are not available for redemption');
      }
      
      redeemItem = { ...mockItem };
      if (redeemItem.inventory === undefined) {
        redeemItem.inventory = 10;
      }
      if (redeemItem.inventory <= 0) {
        throw new Error('Item out of stock');
      }
    }
    
    // Track redemption in local storage as backup
    try {
      const redeemedItems = JSON.parse(localStorage.getItem('redeemed_items') || '[]');
      if (!redeemedItems.includes(itemId)) {
        redeemedItems.push(itemId);
        localStorage.setItem('redeemed_items', JSON.stringify(redeemedItems));
      }
    } catch (localStorageError) {
      console.warn('Could not update localStorage', localStorageError);
    }
    
    // Generate a random 16-digit gift card code
    const generateGiftCardCode = (): string => {
      const characters = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      // For gift cards, we'll use a numeric-only format for better readability
      const numericOnly = '0123456789';
      let code = '';
      
      // Generate a 16-digit code
      for (let i = 0; i < 16; i++) {
        const useChars = redeemItem.category === 'Gift Cards' ? numericOnly : characters;
        code += useChars.charAt(Math.floor(Math.random() * useChars.length));
      }
      
      return code;
    };
    
    // Generate a gift card code
    const giftCardCode = generateGiftCardCode();
    
    // Add the item to the user's inventory
    let inventoryData = {
      userId,
      storeItems: [] as string[],
      redeemItems: [] as string[],
      redeemedCodes: [] as { itemId: string, code: string, redeemDate: string }[]
    };
    
    try {
      const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
      const userInventorySnap = await getDoc(userInventoryRef);
      
      if (userInventorySnap.exists()) {
        const userData = userInventorySnap.data();
        Object.assign(inventoryData, userData);
      }
    } catch (inventoryError) {
      console.warn('Could not fetch user inventory from Firestore', inventoryError);
      // Try to get from localStorage if Firestore fails
      try {
        const localInventory = localStorage.getItem(`inventory_${userId}`);
        if (localInventory) {
          inventoryData = JSON.parse(localInventory);
        }
      } catch (localStorageError) {
        console.warn('Could not get inventory from localStorage', localStorageError);
      }
    }
    
    // Add the item to redeemed items list
    if (!inventoryData.redeemItems.includes(redeemItem.id)) {
      inventoryData.redeemItems.push(redeemItem.id);
    }
    
    // Store the gift card code in the user's inventory
    if (!inventoryData.redeemedCodes) {
      inventoryData.redeemedCodes = [];
    }
    
    inventoryData.redeemedCodes.push({
      itemId: redeemItem.id,
      code: giftCardCode,
      redeemDate: new Date().toISOString()
    });
    
    // Save inventory to both Firestore and localStorage for redundancy
    try {
      const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
      await setDoc(userInventoryRef, inventoryData, { merge: true });
    } catch (saveError) {
      console.warn('Could not save inventory to Firestore', saveError);
    }
    
    // Always save to localStorage as backup
    try {
      localStorage.setItem(`inventory_${userId}`, JSON.stringify(inventoryData));
    } catch (localStorageError) {
      console.warn('Could not save inventory to localStorage', localStorageError);
    }
    
    // Try to save user activity and transaction
    try {
      await saveUserActivity({
        id: `redeem-${Date.now()}`,
        userId,
        type: 'redeem',
        title: `Redeemed ${redeemItem.name}`,
        description: `You redeemed ${redeemItem.name} for ${redeemItem.price} $LOKA tokens.`,
        date: new Date().toISOString(),
        tokensEarned: -redeemItem.price,
        details: {
          itemId: redeemItem.id,
          itemCategory: redeemItem.category,
          price: redeemItem.price
        }
      });
      
      await saveUserTransaction({
        id: `redeem-tx-${Date.now()}`,
        userId,
        type: 'spending',
        amount: redeemItem.price,
        date: new Date().toISOString(),
        description: `Redeemed ${redeemItem.name}`,
        source: 'store'
      });
    } catch (activityError) {
      console.warn('Could not save activity/transaction', activityError);
      // Non-critical error, continue
    }
    
    return { 
      success: true, 
      item: redeemItem,
      giftCardCode: giftCardCode
    };
  } catch (error) {
    console.error('Error redeeming item:', error);
    throw error;
  }
};

// Seed store items from mock data
export const seedStoreItems = async () => {
  try {
    console.log('Starting to seed store items...');
    console.log(`Total mock items: ${mockStoreItems.length}`);
    
    // Use multiple batches if needed (Firestore has a limit of 500 operations per batch)
    const batchSize = 100;
    const batches = [];
    
    for (let i = 0; i < mockStoreItems.length; i += batchSize) {
      const batch = writeBatch(db);
      const currentBatchItems = mockStoreItems.slice(i, i + batchSize);
      
      console.log(`Processing batch ${batches.length + 1} with ${currentBatchItems.length} items`);
      
      // For each mock item, create a document with the same ID
      for (const item of currentBatchItems) {
        const docRef = doc(db, STORE_ITEMS_COLLECTION, item.id);
        
        // Set the item data with the document ID
        batch.set(docRef, {
          ...item,
          purchasedBy: item.purchasedBy || []
        });
      }
      
      batches.push(batch);
    }
    
    // Commit all batches
    for (const batch of batches) {
      await batch.commit();
    }
    
    console.log(`Store items seeded successfully: ${mockStoreItems.length} items`);
    
    // Double check that items were seeded correctly
    const storeItemsCollection = collection(db, STORE_ITEMS_COLLECTION);
    const storeItemsSnapshot = await getDocs(storeItemsCollection);
    console.log(`Verified items in Firestore: ${storeItemsSnapshot.docs.length}`);
    
    return true;
  } catch (error) {
    console.error('Error seeding store items:', error);
    return false;
  }
};

// Force reseed all store items (for admin use)
export const forceReseedStoreItems = async () => {
  try {
    // Clear the initialization flag
    localStorage.removeItem('store_initialized');
    localStorage.removeItem('store_items_cache');
    
    // Delete all existing store items
    const storeItemsCollection = collection(db, STORE_ITEMS_COLLECTION);
    const storeItemsSnapshot = await getDocs(storeItemsCollection);
    
    // Use batches for deletion too
    const batchSize = 100;
    const batches = [];
    let currentBatch = writeBatch(db);
    let operationCount = 0;
    
    for (const docSnapshot of storeItemsSnapshot.docs) {
      currentBatch.delete(docSnapshot.ref);
      operationCount++;
      
      if (operationCount === batchSize) {
        batches.push(currentBatch);
        currentBatch = writeBatch(db);
        operationCount = 0;
      }
    }
    
    if (operationCount > 0) {
      batches.push(currentBatch);
    }
    
    // Commit all deletion batches
    for (const batch of batches) {
      await batch.commit();
    }
    
    console.log('Existing store items deleted');
    
    // Seed with fresh data
    const result = await seedStoreItems();
    
    // Set the initialization flag again
    if (result) {
      localStorage.setItem('store_initialized', 'true');
    }
    
    return result;
  } catch (error) {
    console.error('Error reseeding store items:', error);
    return false;
  }
};

// Seed redeem items from mock data
export const seedRedeemItems = async () => {
  try {
    const batch = writeBatch(db);
    const redeemItemsCollection = collection(db, REDEEM_ITEMS_COLLECTION);
    
    // Filter out Gift Cards category items
    const filteredRedeemItems = mockRedeemItems.filter(item => item.category !== "Gift Cards");
    
    // For each mock item, create a document with the same ID if possible
    for (const item of filteredRedeemItems) {
      let docRef;
      
      // If the item has an ID, try to use it
      if (item.id && item.id.trim() !== '') {
        docRef = doc(db, REDEEM_ITEMS_COLLECTION, item.id);
      } else {
        // Otherwise create a new document with auto-generated ID
        docRef = doc(redeemItemsCollection);
      }
      
      // Set the item data with the document ID
      batch.set(docRef, {
        ...item,
        id: docRef.id,
        redeemedBy: item.redeemedBy || [],
        inventory: item.inventory || 10
      });
    }
    
    await batch.commit();
    console.log('Redeem items seeded successfully');
  } catch (error) {
    console.error('Error seeding redeem items:', error);
  }
};

// Get user's active XP boosts
export const getUserActiveXpBoosts = async (userId: string) => {
  try {
    const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
    const userInventorySnap = await getDoc(userInventoryRef);
    
    if (!userInventorySnap.exists()) {
      return [];
    }
    
    const userData = userInventorySnap.data();
    const activeXpBoosts = userData.activeXpBoosts || [];
    
    // Filter out expired boosts
    const now = new Date().toISOString();
    return activeXpBoosts.filter((boost: any) => boost.expiresAt > now);
  } catch (error) {
    console.error('Error getting user active XP boosts:', error);
    return [];
  }
};

// Get user's inventory
export const getUserInventory = async (userId: string) => {
  try {
    const userInventoryRef = doc(db, USER_INVENTORY_COLLECTION, userId);
    const userInventorySnap = await getDoc(userInventoryRef);
    
    if (userInventorySnap.exists()) {
      const inventoryData = userInventorySnap.data();
      
      // Get user's redeemed codes
      const userCodesRef = collection(db, "userRedemptions");
      const userCodesQuery = query(userCodesRef, where("userId", "==", userId));
      const userCodesSnap = await getDocs(userCodesQuery);
      
      const redeemedCodes: any[] = [];
      userCodesSnap.forEach(doc => {
        const data = doc.data();
        if (data.giftCardCode) {
          redeemedCodes.push({
            code: data.giftCardCode,
            itemId: data.itemId,
            redeemDate: data.redemptionDate
          });
        }
      });
      
      return {
        ...inventoryData,
        redeemedCodes,
        // Ensure mysteryBoxes is always defined
        mysteryBoxes: inventoryData.mysteryBoxes || []
      };
    }
    
    return {
      avatars: [],
      badges: [],
      redeemItems: [],
      redeemedCodes: [],
      mysteryBoxes: [],
      activeXpBoosts: []
    };
  } catch (error) {
    console.error("Error getting user inventory:", error);
    return {
      avatars: [],
      badges: [],
      redeemItems: [],
      redeemedCodes: [],
      mysteryBoxes: [],
      activeXpBoosts: []
    };
  }
};

// Get total XP multiplier from all active boosts
export const getUserXpMultiplier = async (userId: string) => {
  try {
    const activeBoosts = await getUserActiveXpBoosts(userId);
    
    if (activeBoosts.length === 0) {
      return 1; // Default multiplier
    }
    
    // Find the highest multiplier among active boosts
    const highestMultiplier = Math.max(...activeBoosts.map((boost: any) => boost.multiplier));
    
    return highestMultiplier;
  } catch (error) {
    console.error('Error calculating XP multiplier:', error);
    return 1; // Default multiplier in case of error
  }
}; 
