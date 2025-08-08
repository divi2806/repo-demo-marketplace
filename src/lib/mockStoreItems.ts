import { StoreItem } from '@/types/store';
import { generateBadge, generateRandomAvatar, generateThemedAvatar, generateXPBoosterIcon } from './diceBearUtils';

export const mockStoreItems: StoreItem[] = [
  {
    id: 'store-1',
    name: '2-Hour XP Booster',
    description: 'Doubles your XP earnings for the next 2 hours. Perfect for short study sessions!',
    category: 'XP Boosters',
    price: 100,
    imageUrl: generateXPBoosterIcon(2, 2),
    effects: {
      type: 'xp_boost',
      value: 2, // 2x multiplier
      duration: 2 // 2 hours
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-2',
    name: '8-Hour XP Booster',
    description: 'Doubles your XP earnings for the next 8 hours. Great for full-day study marathons!',
    category: 'XP Boosters',
    price: 350,
    imageUrl: generateXPBoosterIcon(8, 2),
    effects: {
      type: 'xp_boost',
      value: 2, // 2x multiplier
      duration: 8 // 8 hours
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-3',
    name: '24-Hour XP Booster',
    description: 'Doubles your XP earnings for a full day. Maximum boost for maximum progress!',
    category: 'XP Boosters',
    price: 800,
    imageUrl: generateXPBoosterIcon(24, 2),
    effects: {
      type: 'xp_boost',
      value: 2, // 2x multiplier
      duration: 24 // 24 hours
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-4',
    name: 'Algorithm Master Badge',
    description: 'Show off your algorithm skills with this exclusive badge on your profile.',
    category: 'Badges',
    price: 500,
    imageUrl: generateBadge('Algorithm Master'),
    effects: {
      type: 'badge',
      imageUrl: generateBadge('Algorithm Master'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-5',
    name: 'Problem Solver Badge',
    description: 'Display your problem-solving prowess with this premium badge.',
    category: 'Badges',
    price: 450,
    imageUrl: generateBadge('Problem Solver'),
    effects: {
      type: 'badge',
      imageUrl: generateBadge('Problem Solver'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-6',
    name: 'Ninja Avatar',
    description: 'A sleek ninja-themed avatar for your profile.',
    category: 'Avatars',
    price: 600,
    imageUrl: generateThemedAvatar('ninja', 'avataaars'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('ninja', 'avataaars'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-7',
    name: 'Wizard Avatar',
    description: 'A magical wizard-themed avatar for your profile.',
    category: 'Avatars',
    price: 600,
    imageUrl: generateThemedAvatar('wizard', 'avataaars'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('wizard', 'avataaars'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-8',
    name: 'Cyberpunk Avatar',
    description: 'A futuristic cyberpunk-themed avatar for your profile.',
    category: 'Avatars',
    price: 700,
    imageUrl: generateThemedAvatar('cyberpunk', 'avataaars'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('cyberpunk', 'avataaars'),
      rarity: 'epic'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-9',
    name: 'Common Mystery Box',
    description: 'Contains a random badge, avatar, or XP booster. Most items are common, but there\'s a small chance for rare items!',
    category: 'Mystery Boxes',
    price: 300,
    imageUrl: 'https://api.dicebear.com/6.x/shapes/svg?seed=mystery-common&backgroundColor=b8c1ec,eebbc3&size=4&colorful=true',
    effects: {
      type: 'mystery',
      rarity: 'common'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-10',
    name: 'Premium Mystery Box',
    description: 'Contains a random badge, avatar, or XP booster. Higher chance for rare and epic items!',
    category: 'Mystery Boxes',
    price: 750,
    imageUrl: 'https://api.dicebear.com/6.x/shapes/svg?seed=mystery-rare&backgroundColor=3498db,8e44ad&size=4&colorful=true',
    effects: {
      type: 'mystery',
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-11',
    name: 'Legendary Mystery Box',
    description: 'Contains a random badge, avatar, or XP booster. Guaranteed epic or legendary item!',
    category: 'Mystery Boxes',
    price: 1500,
    imageUrl: 'https://api.dicebear.com/6.x/shapes/svg?seed=mystery-legendary&backgroundColor=f39c12,e74c3c&size=4&colorful=true',
    effects: {
      type: 'mystery',
      rarity: 'legendary'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-12',
    name: 'Ultimate XP Booster',
    description: 'Triples your XP earnings for 4 hours. The most powerful XP boost available!',
    category: 'XP Boosters',
    price: 1000,
    imageUrl: generateXPBoosterIcon(4, 3),
    effects: {
      type: 'xp_boost',
      value: 3, // 3x multiplier
      duration: 4 // 4 hours
    },
    dateCreated: new Date().toISOString()
  },
  // New XP Boosters
  {
    id: 'store-13',
    name: '4-Hour XP Booster',
    description: 'Doubles your XP earnings for 4 hours. Great for afternoon coding sessions!',
    category: 'XP Boosters',
    price: 200,
    imageUrl: generateXPBoosterIcon(4, 2),
    effects: {
      type: 'xp_boost',
      value: 2,
      duration: 4
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-14',
    name: '12-Hour XP Booster',
    description: 'Doubles your XP earnings for 12 hours. Perfect for weekend projects!',
    category: 'XP Boosters',
    price: 500,
    imageUrl: generateXPBoosterIcon(12, 2),
    effects: {
      type: 'xp_boost',
      value: 2,
      duration: 12
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-15',
    name: 'Super XP Booster',
    description: '2.5x XP multiplier for 6 hours. Take your learning to the next level!',
    category: 'XP Boosters',
    price: 750,
    imageUrl: generateXPBoosterIcon(6, 2.5),
    effects: {
      type: 'xp_boost',
      value: 2.5,
      duration: 6
    },
    dateCreated: new Date().toISOString()
  },
  // New Badges
  {
    id: 'store-16',
    name: 'Full Stack Developer Badge',
    description: 'Show that you\'re a master of both frontend and backend technologies.',
    category: 'Badges',
    price: 600,
    imageUrl: generateBadge('Full Stack Developer'),
    effects: {
      type: 'badge',
      imageUrl: generateBadge('Full Stack Developer'),
      rarity: 'epic'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-17',
    name: 'Database Wizard Badge',
    description: 'Display your expertise in database design and optimization.',
    category: 'Badges',
    price: 550,
    imageUrl: generateBadge('Database Wizard'),
    effects: {
      type: 'badge',
      imageUrl: generateBadge('Database Wizard'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-18',
    name: 'UI/UX Master Badge',
    description: 'Show your skills in creating beautiful and user-friendly interfaces.',
    category: 'Badges',
    price: 550,
    imageUrl: generateBadge('UI/UX Master'),
    effects: {
      type: 'badge',
      imageUrl: generateBadge('UI/UX Master'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-19',
    name: 'AI Specialist Badge',
    description: 'Display your expertise in artificial intelligence and machine learning.',
    category: 'Badges',
    price: 800,
    imageUrl: generateBadge('AI Specialist'),
    effects: {
      type: 'badge',
      imageUrl: generateBadge('AI Specialist'),
      rarity: 'epic'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-20',
    name: 'Blockchain Pioneer Badge',
    description: 'Show that you\'re at the forefront of blockchain technology.',
    category: 'Badges',
    price: 850,
    imageUrl: generateBadge('Blockchain Pioneer'),
    effects: {
      type: 'badge',
      imageUrl: generateBadge('Blockchain Pioneer'),
      rarity: 'epic'
    },
    dateCreated: new Date().toISOString()
  },
  // New Avatars
  {
    id: 'store-21',
    name: 'Superhero Avatar',
    description: 'A heroic avatar for the coding champion that you are!',
    category: 'Avatars',
    price: 650,
    imageUrl: generateThemedAvatar('superhero', 'avataaars'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('superhero', 'avataaars'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-22',
    name: 'Detective Avatar',
    description: 'A sleuth-themed avatar for those who love to solve mysteries in code.',
    category: 'Avatars',
    price: 600,
    imageUrl: generateThemedAvatar('detective', 'avataaars'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('detective', 'avataaars'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-23',
    name: 'Astronaut Avatar',
    description: 'An astronaut-themed avatar for exploring the cosmos of code.',
    category: 'Avatars',
    price: 700,
    imageUrl: generateThemedAvatar('astronaut', 'avataaars'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('astronaut', 'avataaars'),
      rarity: 'rare'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-24',
    name: 'Steampunk Avatar',
    description: 'A retro-futuristic steampunk-themed avatar.',
    category: 'Avatars',
    price: 750,
    imageUrl: generateThemedAvatar('steampunk', 'avataaars'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('steampunk', 'avataaars'),
      rarity: 'epic'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-25',
    name: 'Alien Avatar',
    description: 'An otherworldly avatar for those with alien coding skills!',
    category: 'Avatars',
    price: 800,
    imageUrl: generateThemedAvatar('alien', 'bottts'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('alien', 'bottts'),
      rarity: 'epic'
    },
    dateCreated: new Date().toISOString()
  },
  {
    id: 'store-26',
    name: 'Quantum Coder Avatar',
    description: 'A futuristic quantum-themed avatar for next-level coders.',
    category: 'Avatars',
    price: 900,
    imageUrl: generateThemedAvatar('quantum', 'pixel-art'),
    effects: {
      type: 'avatar',
      imageUrl: generateThemedAvatar('quantum', 'pixel-art'),
      rarity: 'legendary'
    },
    dateCreated: new Date().toISOString()
  }
]; 