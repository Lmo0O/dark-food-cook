export type IngredientId =
  | 'tentacle_fruit'
  | 'crystal_mushroom'
  | 'jelly_eyeball'
  | 'toothpaste'
  | 'devil_fruit'
  | 'worm_can'
  | 'flame_chili'
  | 'aa_battery';

export type MonsterId = 'purple_fuzz' | 'octopus_chef' | 'treant';

export type DishEffectType =
  | 'electric'
  | 'fire'
  | 'bubbles'
  | 'mystic'
  | 'bouncy'
  | 'toxic'
  | 'mosaic'
  | 'charcoal';

export type DishShapeType =
  | 'cauldron_soup'
  | 'jelly_pudding'
  | 'skewer_platter'
  | 'volcano_stew'
  | 'spark_ramen'
  | 'mosaic_cube';

export type MonsterReactionType =
  | 'love'
  | 'fire'
  | 'shock'
  | 'petrify'
  | 'eyeroll';

export type DonenessZone = 'raw' | 'perfect' | 'burnt';

export type PotionId = 'giant_potion' | 'rainbow_dust';

export type ShiftEventType = 'none' | 'blackout' | 'rush';

export type MonsterHoverHint = 'none' | 'like' | 'dislike';

export type QualityLevel = 'lowpoly' | 'stylized' | 'performance';

export type CameraMode = 'smooth' | 'fixed';

export type Handedness = 'right' | 'left';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'receipt';

export interface IngredientMeta {
  id: IngredientId;
  name: string;
  color: string;
  accentColor: string;
  soupHex: number;
  side: 'left' | 'right';
  heatDelta: number; // positive heats pot, negative cools pot
  tags: string[];
}

export interface MonsterMeta {
  id: MonsterId;
  name: string;
  title: string;
  accentColor: string;
  seatX: number;
  likes: IngredientId[];
  forbidden: IngredientId[];
}

export interface DishSpec {
  id: string;
  name: string;
  subtitle: string;
  isSignature: boolean;
  isMutation: boolean;
  isFailed?: boolean;
  potionBoosted?: PotionId | null;
  ingredients: [IngredientId, IngredientId, IngredientId];
  primaryHex: number;
  secondaryHex: number;
  emissiveHex: number;
  shape: DishShapeType;
  effect: DishEffectType;
  scale: number;
}

export interface TasteEvaluation {
  success: boolean;
  stars: number;
  moneyDelta: number;
  comboApplied: number;
  doneness: DonenessZone;
  reaction: MonsterReactionType;
  comment: string;
  rareHint?: string;
  orderMatchCount: number;
  isMistake: boolean;
}

export interface RecipeEntry {
  dish: DishSpec;
  discoveredAt: number;
  bestStars: number;
  lastMonsterId: MonsterId;
  lastComment: string;
  cookCount: number;
}

export interface OrderSpec {
  monsterId: MonsterId;
  cravings: IngredientId[];
  isMystery: boolean;
}

export interface GameSettings {
  sfxVolume: number;
  bgmVolume: number;
  handedness: Handedness;
  cameraMode: CameraMode;
  quality: QualityLevel;
}

export interface ShiftStats {
  dayNumber: number;
  dishesServed: number;
  successfulDishes: number;
  dishRevenue: number;
  newRecipesCount: number;
  researchBonus: number;
  medicalPenalty: number;
  mistakeCount: number;
  trashCount: number;
  explosionCount: number;
  wasteAndExplosionFee: number;
  maxCombo: number;
  netRevenue: number;
}

export interface FloatingToast {
  id: number;
  text: string;
  subtext?: string;
  tone: 'positive' | 'negative' | 'warning' | 'gold';
}
