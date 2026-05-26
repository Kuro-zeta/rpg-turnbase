export type WeaponType = 'Greatsword' | 'Spellblade' | 'Shadow Dagger' | 'Celestial Staff';

export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export interface Weapon {
  id: string;
  name: string;
  type: WeaponType;
  rarity: Rarity;
  physicalDmg: number;
  magicDmg: number;
  critRate: number; // 0 to 1
  lifesteal: number; // 0 to 1
  skillName: string;
  skillDescription: string;
  flavorText: string;
  moralAlignment?: 'Light' | 'Void' | 'Neutral';
}

export interface CraftingIngredient {
  id: string;
  name: string;
  description: string;
  type: 'Ore' | 'Runic' | 'Core' | 'Alloy' | 'Scale';
  pixelArtType: string;
  rarity: Rarity;
  baseQuantity: number;
}

export interface PlayerProfile {
  id: string;
  username: string;
  level: number;
  xp: number;
  gold: number;
  moralKarma: number; // positive is Light, negative is Void
  inventory: {
    ingredients: Record<string, number>;
    weapons: Weapon[];
  };
  equippedWeaponId: string | null;
  clanName: string | null;
  clanRole: 'Leader' | 'Member' | null;
  rankPoints: number; // multiplayer rank points
  seasonCompletedQuests: string[];
  selectedClassId?: string;
  unlockedClassIds?: string[];
}

export interface EnemyTemplate {
  name: string;
  maxHp: number;
  maxMp: number;
  physicalDmg: number;
  magicDmg: number;
  defense: number;
  pixelArtType: string;
  rewards: {
    gold: number;
    xp: number;
    materials: { ingredientId: string; chance: number; qty: [number, number] }[];
  };
}

export interface BattleCharacter {
  name: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  isPlayer: boolean;
  activeEffects: { type: 'Shield' | 'Poison' | 'Empower' | 'Stun'; duration: number; value: number }[];
  equippedWeapon?: Weapon | null;
}

export interface Clan {
  name: string;
  tag: string;
  description: string;
  leader: string;
  membersCount: number;
  totalRankPoints: number;
  xp: number;
  level: number;
}

export interface LeaderboardEntry {
  username: string;
  rankPoints: number;
  level: number;
  clanName: string | null;
  moralAlignment: 'Light' | 'Void' | 'Neutral';
}

export interface StoryChapter {
  id: string;
  title: string;
  description: string;
  narrative: string;
  choices: StoryChoice[];
}

export interface StoryChoice {
  text: string;
  outcomeNarrative: string;
  karmaChange: number; // Positive = Light, Negative = Void
  rewards: {
    gold?: number;
    xp?: number;
    ingredients?: Record<string, number>;
  };
  nextChapterId: string | 'combat_shadow' | 'combat_golem' | 'ending_light' | 'ending_void' | 'ending_neutral';
}
