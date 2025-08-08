// Store Item interface for items like XP boosters, badges, avatars, etc.
export interface StoreItem {
  id: string;
  name: string;
  description: string;
  category: "XP Boosters" | "Badges" | "Avatars" | "Mystery Boxes";
  price: number;
  imageUrl: string;
  effects: {
    type: "xp_boost" | "badge" | "avatar" | "mystery";
    value?: number;
    duration?: number; // in hours for XP boosters
    imageUrl?: string; // for badges and avatars
    rarity?: "common" | "rare" | "epic" | "legendary"; // for badges and mystery boxes
  };
  purchasedBy?: string[]; // Array of user IDs who have purchased this item
  dateCreated: string;
}

// Redeem Item interface for gift cards, subscriptions, etc.
export interface RedeemItem {
  id: string;
  name: string;
  description: string;
  category: "Gift Cards" | "Memberships" | "Subscriptions" | "Hardware";
  price: number;
  imageUrl: string;
  details: {
    provider?: string; // For gift cards and subscriptions
    value?: number; // For gift cards (in USD)
    duration?: number; // For subscriptions (in months)
    restrictions?: string; // Any usage restrictions
    redemptionSteps?: string; // How to redeem
  };
  inventory: number; // How many are available
  redeemedBy?: string[]; // Array of user IDs who have redeemed this item
  dateCreated: string;
} 