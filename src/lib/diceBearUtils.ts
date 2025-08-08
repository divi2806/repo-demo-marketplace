import { v4 as uuidv4 } from 'uuid';

// DiceBear API base URL
const DICEBEAR_API_BASE = 'https://api.dicebear.com/6.x';

// Available DiceBear styles for avatars
export type AvatarStyle = 
  | 'adventurer' 
  | 'adventurer-neutral' 
  | 'avataaars' 
  | 'big-ears' 
  | 'big-smile' 
  | 'bottts' 
  | 'croodles' 
  | 'fun-emoji' 
  | 'icons' 
  | 'identicon' 
  | 'lorelei' 
  | 'micah' 
  | 'miniavs' 
  | 'notionists' 
  | 'open-peeps' 
  | 'personas' 
  | 'pixel-art' 
  | 'shapes';

// Available DiceBear styles for badges
export type BadgeStyle = 
  | 'identicon' 
  | 'shapes' 
  | 'bottts' 
  | 'pixel-art' 
  | 'icons';

// Generate a random avatar URL using DiceBear
export const generateRandomAvatar = (style: AvatarStyle = 'avataaars'): string => {
  // Generate a random seed
  const seed = uuidv4();
  
  // Add customization options based on the style
  let options = '';
  
  if (style === 'avataaars') {
    options = [
      'mouth=smile,surprised,tongue',
      'eyes=happy,surprised,wink',
      'top=shortHair,longHair',
      'accessories=prescription01,prescription02,round',
      'facialHair=beardMajestic,beardLight',
      'clothesColor=blue,red,black,green'
    ].join('&');
  } else if (style === 'bottts') {
    options = [
      'colorful=true',
      'mouthChance=100',
      'sidesChance=100',
      'textureChance=50'
    ].join('&');
  } else if (style === 'pixel-art') {
    options = [
      'colorful=true',
      'hair=true',
      'beard=true',
      'accessories=true'
    ].join('&');
  }
  
  // Return the URL with the options
  return `${DICEBEAR_API_BASE}/${style}/svg?seed=${seed}&${options}`;
};

// Generate an XP booster icon
export const generateXPBoosterIcon = (duration: number, multiplier: number): string => {
  // Create a unique seed based on duration and multiplier
  const seed = `xp-boost-${duration}h-${multiplier}x-${Math.floor(Math.random() * 1000)}`;
  
  // Use the identicon style for XP boosters with bright colors
  const colors = 'ffdd00,ffa700,ff7b00,ff4d00,ff0000'; // Yellow to red gradient
  
  // For special boosters, use different colors
  if (multiplier >= 3) {
    // Purple to pink for high multipliers
    return `https://api.dicebear.com/6.x/identicon/svg?seed=${seed}&backgroundColor=8a2be2,9932cc,8b008b,9400d3,8a00ff&scale=80&size=64`;
  } else if (duration >= 24) {
    // Blue to cyan for long duration
    return `https://api.dicebear.com/6.x/identicon/svg?seed=${seed}&backgroundColor=1e90ff,00bfff,0099cc,1a8cff,0073e6&scale=80&size=64`;
  } else {
    // Default yellow to red for regular boosters
    return `https://api.dicebear.com/6.x/identicon/svg?seed=${seed}&backgroundColor=${colors}&scale=80&size=64`;
  }
};

// Generate a themed avatar URL using DiceBear with improved options
export const generateThemedAvatar = (theme: string, style: AvatarStyle = 'avataaars'): string => {
  // For mystery box avatars, use simple format
  if (theme.includes('mystery')) {
    return `https://api.dicebear.com/6.x/${style}/svg?seed=${theme}`;
  }
  
  // For other avatars, use more customization
  const seed = `${theme}-${Math.random().toString(36).substring(2, 10)}`;
  
  let options: string[] = [];
  
  if (style === 'avataaars') {
    // Add options based on theme
    switch (theme) {
      case 'ninja':
        options = [
          'top=turban,hijab',
          'accessories=sunglasses,eyepatch',
          'clothesColor=black,gray',
          'facialHair=none'
        ];
        break;
      case 'wizard':
        options = [
          'top=hat,turban,winterHat4',
          'hairColor=white,gray,silver',
          'clothesColor=blue,purple',
          'accessories=prescription01,prescription02'
        ];
        break;
      case 'hacker':
        options = [
          'top=shortHair,frizzle',
          'accessories=sunglasses,prescription01',
          'clothesColor=black,gray',
          'facialHair=beardMedium,beardLight'
        ];
        break;
      case 'detective':
        options = [
          'top=shortHair,hat',
          'accessories=prescription01,prescription02,round',
          'clothesColor=gray,black,blue',
          'facialHair=beardMajestic,beardLight'
        ];
        break;
      case 'astronaut':
        options = [
          'top=shortHair,frizzle',
          'accessories=prescription01,round',
          'clothesColor=white,gray',
          'facialHair=none'
        ];
        break;
      case 'superhero':
        options = [
          'top=shortHair,longHair',
          'accessories=sunglasses',
          'clothesColor=red,blue',
          'facialHair=none'
        ];
        break;
      case 'steampunk':
        options = [
          'top=hat,longHair',
          'accessories=prescription01,prescription02',
          'clothesColor=brown,gray',
          'facialHair=beardMajestic,beardMedium'
        ];
        break;
      default:
        // Default options for basic avatars
        options = [
          'mouth=smile,surprised,tongue',
          'eyes=happy,surprised,wink',
          'top=shortHair,longHair',
          'accessories=prescription01,prescription02,round',
          'facialHair=beardMajestic,beardLight',
          'clothesColor=blue,red,black,green'
        ];
    }
  } else if (style === 'bottts') {
    // Options for bottts style (robot-like avatars)
    options = [
      'colorful=true',
      'mouthChance=100',
      'sidesChance=100',
      'textureChance=50'
    ];
  } else if (style === 'pixel-art') {
    // Options for pixel-art style
    options = [
      'colorful=true',
      'hair=true',
      'beard=true',
      'accessories=true'
    ];
  }
  
  return `https://api.dicebear.com/6.x/${style}/svg?seed=${seed}&${options.join('&')}`;
};

// Generate a badge URL using DiceBear
export const generateBadge = (name: string, style: BadgeStyle = 'icons', rarity: string = 'common'): string => {
  // Use the name as seed for deterministic results
  const seed = name;
  
  // Set colors based on rarity with brighter, more vibrant options that match the product theme
  let colors = '';
  switch (rarity) {
    case 'common':
      colors = '7f5af0,6930c3'; // Bright purple shades
      break;
    case 'rare':
      colors = '4361ee,4895ef'; // Bright blue shades
      break;
    case 'epic':
      colors = 'b100e8,9d4edd'; // Vibrant purple shades
      break;
    case 'legendary':
      colors = 'ff9e00,ff7b00'; // Bright orange/gold shades
      break;
    default:
      colors = '7f5af0,6930c3'; // Default to bright purple
  }
  
  // Always use 'icons' style for all badges
  const badgeStyle: BadgeStyle = 'icons';
  
  // Add customization options based on the style
  let options = `backgroundColor=${colors}&size=80`;
  
  // Return the URL with the options
  return `${DICEBEAR_API_BASE}/${badgeStyle}/svg?seed=${seed}&${options}`;
};

// Generate a mystery box reward
export const generateMysteryBoxReward = (rarity: string = 'common'): {
  type: 'xp_boost' | 'badge' | 'avatar' | 'tokens';
  value: number;
  name: string;
  imageUrl: string;
  duration?: number;
  rarity: string;
  txSignature?: string;
} => {
  // Set probabilities based on rarity
  let probabilities: {[key: string]: number} = {
    xp_boost: 0.3,
    badge: 0.3,
    avatar: 0.3,
    tokens: 0.1
  };
  
  // Adjust probabilities based on rarity
  if (rarity === 'rare') {
    probabilities = {
      xp_boost: 0.25,
      badge: 0.3,
      avatar: 0.3,
      tokens: 0.15
    };
  } else if (rarity === 'epic') {
    probabilities = {
      xp_boost: 0.2,
      badge: 0.25,
      avatar: 0.25,
      tokens: 0.3
    };
  } else if (rarity === 'legendary') {
    probabilities = {
      xp_boost: 0.2,
      badge: 0.25,
      avatar: 0.25,
      tokens: 0.3
    };
  }
  
  // Add some randomness to the probabilities
  const randomFactor = 0.05;
  Object.keys(probabilities).forEach(key => {
    probabilities[key] += (Math.random() * randomFactor * 2) - randomFactor;
  });
  
  // Normalize probabilities
  const sum = Object.values(probabilities).reduce((a, b) => a + b, 0);
  Object.keys(probabilities).forEach(key => {
    probabilities[key] /= sum;
  });
  
  // Determine the reward type based on probabilities
  const random = Math.random();
  let type: 'xp_boost' | 'badge' | 'avatar' | 'tokens';
  let cumulativeProbability = 0;
  
  for (const [key, probability] of Object.entries(probabilities)) {
    cumulativeProbability += probability;
    if (random <= cumulativeProbability) {
      type = key as 'xp_boost' | 'badge' | 'avatar' | 'tokens';
      break;
    }
  }
  
  // Default to badge if somehow no type was selected
  type = type || 'badge';
  
  // Generate reward based on type and rarity
  switch (type) {
    case 'xp_boost':
      const boostValues = {
        common: { multiplier: 1.5, duration: 1, name: 'Small XP Boost' },
        rare: { multiplier: 2, duration: 2, name: 'Medium XP Boost' },
        epic: { multiplier: 2.5, duration: 4, name: 'Large XP Boost' },
        legendary: { multiplier: 3, duration: 8, name: 'Massive XP Boost' }
      };
      
      // Add some randomness to the boost values
      const multiplierBonus = Math.random() * 0.5;
      const durationBonus = Math.floor(Math.random() * 2);
      
      const finalMultiplier = boostValues[rarity as keyof typeof boostValues].multiplier + 
                             (rarity !== 'common' ? multiplierBonus : 0);
      const finalDuration = boostValues[rarity as keyof typeof boostValues].duration + 
                           (rarity !== 'common' ? durationBonus : 0);
      
      return {
        type: 'xp_boost',
        value: parseFloat(finalMultiplier.toFixed(1)),
        duration: finalDuration,
        name: boostValues[rarity as keyof typeof boostValues].name,
        imageUrl: generateXPBoosterIcon(finalDuration, finalMultiplier),
        rarity,
        txSignature: uuidv4()
      };
    
    case 'badge':
      const badgeNames = {
        common: [
          'Novice Coder', 
          'Code Explorer', 
          'Bug Hunter', 
          'Script Kiddie', 
          'Syntax Learner',
          'Code Apprentice',
          'HTML Hero',
          'CSS Crafter'
        ],
        rare: [
          'Code Artisan', 
          'Algorithm Master', 
          'Debugging Wizard', 
          'Function Crafter', 
          'Pattern Matcher',
          'API Explorer',
          'Database Wizard',
          'UI/UX Master'
        ],
        epic: [
          'Code Architect', 
          'Syntax Sage', 
          'Logic Luminary', 
          'Data Wizard', 
          'API Master',
          'Full Stack Developer',
          'DevOps Engineer',
          'Security Specialist'
        ],
        legendary: [
          'Code Legend', 
          'Algorithm Oracle', 
          'Coding Virtuoso', 
          'Tech Titan', 
          'Binary Overlord',
          'AI Specialist',
          'Blockchain Pioneer',
          'Quantum Coder'
        ]
      };
      
      const badgeName = badgeNames[rarity as keyof typeof badgeNames][
        Math.floor(Math.random() * badgeNames[rarity as keyof typeof badgeNames].length)
      ];
      
      // Generate a unique badge style for each rarity
      const badgeStyles: {[key: string]: BadgeStyle} = {
        common: 'icons',
        rare: 'icons',
        epic: 'icons',
        legendary: 'icons'
      };
      
      // Always use icons style for consistency with the badge display in the store
      const badgeStyle: BadgeStyle = 'icons';
      
      return {
        type: 'badge',
        value: 0,
        name: badgeName,
        imageUrl: generateBadge(badgeName, badgeStyle, rarity),
        rarity,
        txSignature: uuidv4()
      };
    
    case 'avatar':
      const avatarThemes = {
        common: ['basic', 'simple', 'casual', 'student', 'coder'],
        rare: ['ninja', 'wizard', 'hacker', 'detective', 'astronaut'],
        epic: ['cyberpunk', 'robot', 'alien', 'superhero', 'steampunk'],
        legendary: ['cosmic', 'digital', 'quantum', 'mythic', 'celestial']
      };
      
      // Get all themes for the current rarity and better
      const availableThemes: string[] = [];
      
      if (rarity === 'common') {
        availableThemes.push(...avatarThemes.common);
      } else if (rarity === 'rare') {
        availableThemes.push(...avatarThemes.rare);
        // Add a few common themes with low probability
        if (Math.random() < 0.3) {
          availableThemes.push(...avatarThemes.common.slice(0, 2));
        }
      } else if (rarity === 'epic') {
        availableThemes.push(...avatarThemes.epic);
        // Add a few rare themes with medium probability
        if (Math.random() < 0.4) {
          availableThemes.push(...avatarThemes.rare.slice(0, 3));
        }
      } else if (rarity === 'legendary') {
        availableThemes.push(...avatarThemes.legendary);
        // Add a few epic themes with high probability
        if (Math.random() < 0.5) {
          availableThemes.push(...avatarThemes.epic.slice(0, 2));
        }
      }
      
      // Select a random theme from available ones
      const avatarTheme = availableThemes[Math.floor(Math.random() * availableThemes.length)];
      
      // Use different avatar styles based on rarity and theme
      const avatarStyles: {[key: string]: AvatarStyle} = {
        common: 'avataaars',
        rare: 'avataaars',
        epic: 'bottts',
        legendary: 'pixel-art'
      };
      
      // Define custom styles for specific themes
      const themeStyles: {[key: string]: AvatarStyle} = {
        robot: 'bottts',
        alien: 'bottts',
        cyberpunk: 'pixel-art',
        quantum: 'pixel-art',
        digital: 'pixel-art',
        cosmic: 'pixel-art'
      };
      
      // Choose style based on theme first, then rarity
      const style = themeStyles[avatarTheme] || avatarStyles[rarity] || 'avataaars';
      
      // Generate a random seed for the avatar
      const seed = `mystery-avatar-${avatarTheme}-${Math.random().toString(36).substring(2, 10)}`;
      
      return {
        type: 'avatar',
        value: 0,
        name: `${avatarTheme.charAt(0).toUpperCase() + avatarTheme.slice(1)} Avatar`,
        imageUrl: `https://api.dicebear.com/6.x/${style}/svg?seed=${seed}`,
        rarity,
        txSignature: uuidv4()
      };
    
    case 'tokens':
      const tokenValues = {
        common: { min: 20, max: 80 },
        rare: { min: 75, max: 150 },
        epic: { min: 140, max: 300 },
        legendary: { min: 250, max: 600 }
      };
      
      // Add some randomness to make token amounts less predictable
      const baseMin = tokenValues[rarity as keyof typeof tokenValues].min;
      const baseMax = tokenValues[rarity as keyof typeof tokenValues].max;
      
      // Apply a random factor to the range
      const randomizedMin = Math.floor(baseMin * (0.9 + Math.random() * 0.2));
      const randomizedMax = Math.floor(baseMax * (0.9 + Math.random() * 0.2));
      
      const tokenAmount = Math.floor(
        randomizedMin + Math.random() * (randomizedMax - randomizedMin + 1)
      );
      
      return {
        type: 'tokens',
        value: tokenAmount,
        name: `${tokenAmount} $LOKA Tokens`,
        imageUrl: `https://api.dicebear.com/6.x/shapes/svg?seed=tokens-${tokenAmount}-${Date.now()}&backgroundColor=ff9e00,ff7b00`,
        rarity,
        txSignature: uuidv4()
      };
  }
}; 