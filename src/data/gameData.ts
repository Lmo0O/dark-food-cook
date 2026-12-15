import {
  DishEffectType,
  DishShapeType,
  DishSpec,
  DonenessZone,
  IngredientId,
  IngredientMeta,
  MonsterId,
  MonsterMeta,
  MonsterReactionType,
  OrderSpec,
  PotionId,
  TasteEvaluation,
} from '../types/game';

export const INGREDIENTS: Record<IngredientId, IngredientMeta> = {
  tentacle_fruit: {
    id: 'tentacle_fruit',
    name: '寒冰觸手果',
    color: '#22d3ee',
    accentColor: '#0284c7',
    soupHex: 0x16d4f0,
    side: 'left',
    heatDelta: -0.42, // Cools down fiery pots!
    tags: ['ice', 'sea', 'organic'],
  },
  crystal_mushroom: {
    id: 'crystal_mushroom',
    name: '紫水晶蘑菇',
    color: '#c084fc',
    accentColor: '#7e22ce',
    soupHex: 0xa855f7,
    side: 'left',
    heatDelta: 0.05,
    tags: ['arcane', 'organic', 'crunch'],
  },
  jelly_eyeball: {
    id: 'jelly_eyeball',
    name: '果凍大眼珠',
    color: '#84cc16',
    accentColor: '#ecfccb',
    soupHex: 0x76e026,
    side: 'left',
    heatDelta: -0.08,
    tags: ['bouncy', 'eerie', 'sweet'],
  },
  toothpaste: {
    id: 'toothpaste',
    name: '薄荷牙膏',
    color: '#2dd4bf',
    accentColor: '#ccfbf1',
    soupHex: 0x38e2c4,
    side: 'left',
    heatDelta: -0.45, // Strong cooling agent
    tags: ['mint', 'chemical', 'cool'],
  },
  devil_fruit: {
    id: 'devil_fruit',
    name: '帶角惡魔果',
    color: '#f97316',
    accentColor: '#facc15',
    soupHex: 0xf4511e,
    side: 'right',
    heatDelta: 0.22,
    tags: ['demonic', 'spicy', 'bold'],
  },
  worm_can: {
    id: 'worm_can',
    name: '蠕蟲罐頭',
    color: '#fb7185',
    accentColor: '#be123c',
    soupHex: 0xe86182,
    side: 'right',
    heatDelta: 0.05,
    tags: ['earth', 'wiggly', 'bold'],
  },
  flame_chili: {
    id: 'flame_chili',
    name: '烈焰辣椒',
    color: '#ef4444',
    accentColor: '#fde047',
    soupHex: 0xef2b24,
    side: 'right',
    heatDelta: 0.56, // Boils & ignites pot!
    tags: ['fire', 'spicy', 'explosive'],
  },
  aa_battery: {
    id: 'aa_battery',
    name: 'AA 電池',
    color: '#facc15',
    accentColor: '#1f2937',
    soupHex: 0xf5c418,
    side: 'right',
    heatDelta: 0.48, // High voltage heat + doubles mutation!
    tags: ['electric', 'metal', 'shock'],
  },
};

export const INGREDIENT_LIST: IngredientMeta[] = Object.values(INGREDIENTS);

export const MONSTERS: Record<MonsterId, MonsterMeta> = {
  purple_fuzz: {
    id: 'purple_fuzz',
    name: '三眼紫毛怪',
    title: '重口味大胃王',
    accentColor: '#a855f7',
    seatX: -2.35,
    likes: ['aa_battery', 'worm_can', 'flame_chili', 'devil_fruit'],
    forbidden: ['toothpaste'],
  },
  octopus_chef: {
    id: 'octopus_chef',
    name: '獨眼章魚主廚',
    title: '嚴苛美食評論家',
    accentColor: '#22c55e',
    seatX: 0,
    likes: ['tentacle_fruit', 'jelly_eyeball', 'crystal_mushroom', 'devil_fruit'],
    forbidden: ['aa_battery', 'worm_can'],
  },
  treant: {
    id: 'treant',
    name: '古木樹精',
    title: '森林有機隱士',
    accentColor: '#d97706',
    seatX: 2.35,
    likes: ['crystal_mushroom', 'tentacle_fruit', 'jelly_eyeball', 'worm_can'],
    forbidden: ['aa_battery', 'toothpaste', 'flame_chili'],
  },
};

export const MONSTER_ORDER: MonsterId[] = ['purple_fuzz', 'octopus_chef', 'treant'];

export const RARE_HINTS = [
  '大廚秘訣：電池 + 烈焰辣椒 + 惡魔果 = 噴火高壓電濃湯！',
  '大廚秘訣：果凍大眼珠 + 寒冰觸手果 + 紫水晶蘑菇 = Q彈凝視布丁！',
  '大廚秘訣：牙膏 + 蠕蟲 + 電池 = 會自己跳動的謎之馬賽克生物！',
  '大廚秘訣：辣椒讓鍋子升溫時，丟入「寒冰觸手果」或「薄荷牙膏」可瞬間降溫！',
];

interface SignatureTemplate {
  name: string;
  subtitle: string;
  primaryHex: number;
  secondaryHex: number;
  emissiveHex: number;
  shape: DishShapeType;
  effect: DishEffectType;
  scale?: number;
  isMutation?: boolean;
}

function keyOf(items: IngredientId[]): string {
  return [...items].sort().join('+');
}

const SIGNATURE_RECIPES: Record<string, SignatureTemplate> = {
  [keyOf(['aa_battery', 'flame_chili', 'devil_fruit'])]: {
    name: '噴火高壓電濃湯',
    subtitle: '220V 伏特與岩漿在味蕾上跳探戈',
    primaryHex: 0xff4d1a,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xff7b00,
    shape: 'volcano_stew',
    effect: 'fire',
    scale: 1.15,
  },
  [keyOf(['aa_battery', 'flame_chili', 'aa_battery'])]: {
    name: '雙倍高壓麻辣鍋',
    subtitle: '喝完頭頂會開始發射無線電波',
    primaryHex: 0xf59e0b,
    secondaryHex: 0xef4444,
    emissiveHex: 0xfbbf24,
    shape: 'spark_ramen',
    effect: 'electric',
    scale: 1.1,
  },
  [keyOf(['aa_battery', 'flame_chili', 'tentacle_fruit'])]: {
    name: '冰火電漿觸手湯',
    subtitle: '冰火中和後的奇蹟高壓海味',
    primaryHex: 0x06b6d4,
    secondaryHex: 0xff5722,
    emissiveHex: 0x22d3ee,
    shape: 'spark_ramen',
    effect: 'electric',
  },
  [keyOf(['jelly_eyeball', 'tentacle_fruit', 'crystal_mushroom'])]: {
    name: 'Q 彈凝視布丁',
    subtitle: '布丁上的三顆大眼珠會深情回望你',
    primaryHex: 0x84cc16,
    secondaryHex: 0xc084fc,
    emissiveHex: 0x65a30d,
    shape: 'jelly_pudding',
    effect: 'bouncy',
    scale: 1.1,
  },
  [keyOf(['jelly_eyeball', 'jelly_eyeball', 'toothpaste'])]: {
    name: '冰鎮薄荷凝視凍',
    subtitle: '清涼到眼珠都在打寒顫',
    primaryHex: 0x2dd4bf,
    secondaryHex: 0xa3e635,
    emissiveHex: 0x14b8a6,
    shape: 'jelly_pudding',
    effect: 'bouncy',
  },
  [keyOf(['crystal_mushroom', 'aa_battery', 'jelly_eyeball'])]: {
    name: '紫電魔瞳燉湯',
    subtitle: '秘傳魔法夜光湯，喝了能看穿牆壁',
    primaryHex: 0x9333ea,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xa855f7,
    shape: 'cauldron_soup',
    effect: 'electric',
  },
  [keyOf(['devil_fruit', 'flame_chili', 'worm_can'])]: {
    name: '地獄惡魔蟲蟲鍋',
    subtitle: '會自己扭動逃跑的終極辣味拼盤',
    primaryHex: 0xdc2626,
    secondaryHex: 0xfb7185,
    emissiveHex: 0xef4444,
    shape: 'volcano_stew',
    effect: 'fire',
    scale: 1.12,
  },
  [keyOf(['toothpaste', 'worm_can', 'aa_battery'])]: {
    name: '謎之馬賽克跳動生物',
    subtitle: '高壓催化禁忌突變！它產生了自我意識',
    primaryHex: 0xe879f9,
    secondaryHex: 0x22d3ee,
    emissiveHex: 0xd946ef,
    shape: 'mosaic_cube',
    effect: 'mosaic',
    isMutation: true,
    scale: 1.15,
  },
  [keyOf(['toothpaste', 'aa_battery', 'flame_chili'])]: {
    name: '薄荷電漿爆裂糊',
    subtitle: '冰火兩重天加上直流電擊的奇妙體驗',
    primaryHex: 0x38bdf8,
    secondaryHex: 0xf43f5e,
    emissiveHex: 0x0ea5e9,
    shape: 'mosaic_cube',
    effect: 'mosaic',
    isMutation: true,
  },
  [keyOf(['crystal_mushroom', 'crystal_mushroom', 'crystal_mushroom'])]: {
    name: '純粹紫晶煉金濃湯',
    subtitle: '閃耀魔力的極致結晶濃湯',
    primaryHex: 0xa855f7,
    secondaryHex: 0xf0abfc,
    emissiveHex: 0x9333ea,
    shape: 'cauldron_soup',
    effect: 'mystic',
  },
  [keyOf(['flame_chili', 'flame_chili', 'flame_chili'])]: {
    name: '超新星地獄辣醬',
    subtitle: '連惡魔吃了都會噴火三分鐘',
    primaryHex: 0xb91c1c,
    secondaryHex: 0xfde047,
    emissiveHex: 0xff2a00,
    shape: 'volcano_stew',
    effect: 'fire',
    scale: 1.2,
  },
  [keyOf(['aa_battery', 'aa_battery', 'aa_battery'])]: {
    name: '三倍勁量電解液',
    subtitle: '非生物慎飲！專為電氣怪物特調',
    primaryHex: 0xfacc15,
    secondaryHex: 0x38bdf8,
    emissiveHex: 0xeab308,
    shape: 'spark_ramen',
    effect: 'electric',
  },
  [keyOf(['tentacle_fruit', 'tentacle_fruit', 'jelly_eyeball'])]: {
    name: '深海寒冰克蘇魯凍',
    subtitle: '散發冰藍微光的深海彈性名菜',
    primaryHex: 0x06b6d4,
    secondaryHex: 0x84cc16,
    emissiveHex: 0x0891b2,
    shape: 'jelly_pudding',
    effect: 'bubbles',
  },
  [keyOf(['crystal_mushroom', 'worm_can', 'tentacle_fruit'])]: {
    name: '古森靈氣燉鮮鍋',
    subtitle: '森林樹精最愛的大地海味精華',
    primaryHex: 0x10b981,
    secondaryHex: 0xc084fc,
    emissiveHex: 0x059669,
    shape: 'cauldron_soup',
    effect: 'mystic',
  },
  [keyOf(['devil_fruit', 'jelly_eyeball', 'crystal_mushroom'])]: {
    name: '惡魔之眼舒芙蕾',
    subtitle: '甜辣交織還會自己眨眼的奇幻甜點',
    primaryHex: 0xf97316,
    secondaryHex: 0x84cc16,
    emissiveHex: 0xea580c,
    shape: 'jelly_pudding',
    effect: 'mystic',
  },
  [keyOf(['worm_can', 'toothpaste', 'jelly_eyeball'])]: {
    name: '薄荷泥鰍眼珠凍',
    subtitle: '外觀難以言喻，口感卻意外爽脆',
    primaryHex: 0x14b8a6,
    secondaryHex: 0xfb7185,
    emissiveHex: 0x2dd4bf,
    shape: 'mosaic_cube',
    effect: 'toxic',
    isMutation: true,
  },
  [keyOf(['tentacle_fruit', 'devil_fruit', 'flame_chili'])]: {
    name: '冰火雙極海皇串',
    subtitle: '冰鎮觸手遇上惡魔辣醬，外冰內熱',
    primaryHex: 0xea580c,
    secondaryHex: 0x22d3ee,
    emissiveHex: 0xf97316,
    shape: 'skewer_platter',
    effect: 'fire',
  },
  [keyOf(['toothpaste', 'toothpaste', 'toothpaste'])]: {
    name: '極地口腔清新慕斯',
    subtitle: '吃完連打嗝都是頂級涼爽薄荷味',
    primaryHex: 0x5eead4,
    secondaryHex: 0xe0f2fe,
    emissiveHex: 0x2dd4bf,
    shape: 'jelly_pudding',
    effect: 'bubbles',
  },
  [keyOf(['jelly_eyeball', 'jelly_eyeball', 'jelly_eyeball'])]: {
    name: '千眼凝視果凍塔',
    subtitle: '整座果凍塔都在跟你對看，Q彈到會發抖',
    primaryHex: 0x84cc16,
    secondaryHex: 0xfef08a,
    emissiveHex: 0x65a30d,
    shape: 'jelly_pudding',
    effect: 'bouncy',
    scale: 1.12,
  },
  [keyOf(['devil_fruit', 'crystal_mushroom', 'tentacle_fruit'])]: {
    name: '魔王森林深海串',
    subtitle: '海陸魔界三巨頭串燒，異世界老饕必點',
    primaryHex: 0xf97316,
    secondaryHex: 0x22d3ee,
    emissiveHex: 0xa855f7,
    shape: 'skewer_platter',
    effect: 'mystic',
  },
};

export const SIGNATURE_RECIPE_COUNT = Object.keys(SIGNATURE_RECIPES).length;
export const TOTAL_RECIPE_COUNT = 120;

function blendHex(hexA: number, hexB: number, hexC: number): number {
  const r = (((hexA >> 16) & 255) + ((hexB >> 16) & 255) + ((hexC >> 16) & 255)) / 3;
  const g = (((hexA >> 8) & 255) + ((hexB >> 8) & 255) + ((hexC >> 8) & 255)) / 3;
  const b = ((hexA & 255) + (hexB & 255) + (hexC & 255)) / 3;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}

const ADJECTIVES: Record<IngredientId, string[]> = {
  tentacle_fruit: ['寒冰', '星海', '極凍'],
  crystal_mushroom: ['魔晶', '幽紫', '幻境'],
  jelly_eyeball: ['凝視', 'Q彈', '大眼'],
  toothpaste: ['薄荷', '冰爽', '清涼'],
  devil_fruit: ['惡魔', '雙角', '甜辣'],
  worm_can: ['蠕動', '秘製', '狂野'],
  flame_chili: ['爆炎', '熔岩', '噴火'],
  aa_battery: ['高壓', '閃電', '伏特'],
};

const DISH_NOUNS: Record<DishShapeType, string> = {
  cauldron_soup: '暗黑濃湯',
  jelly_pudding: '魔幻布丁',
  skewer_platter: '串燒拼盤',
  volcano_stew: '熔岩大亂燉',
  spark_ramen: '電漿拉麵',
  mosaic_cube: '謎之馬賽克生物',
};

export function getDonenessZone(stirProgress: number): DonenessZone {
  if (stirProgress < 0.52) return 'raw';
  if (stirProgress <= 0.84) return 'perfect';
  return 'burnt';
}

export function synthesizeDish(
  rawIngredients: IngredientId[],
  doneness: DonenessZone = 'perfect',
  potionBoosted: PotionId | null = null,
): DishSpec {
  const sorted = [...rawIngredients].sort() as [IngredientId, IngredientId, IngredientId];
  const id = sorted.join('+');

  if (doneness === 'burnt') {
    return {
      id: `burnt_${id}`,
      name: '焦黑暗黑炭團',
      subtitle: '攪拌過度火候失控，整鍋燒成神秘黑炭',
      isSignature: false,
      isMutation: false,
      isFailed: true,
      potionBoosted,
      ingredients: sorted,
      primaryHex: 0x18181b,
      secondaryHex: 0x52525b,
      emissiveHex: 0x7f1d1d,
      shape: 'cauldron_soup',
      effect: 'charcoal',
      scale: potionBoosted === 'giant_potion' ? 1.32 : 0.95,
    };
  }

  const sig = SIGNATURE_RECIPES[id];
  const scaleMult = potionBoosted === 'giant_potion' ? 1.35 : 1.0;

  if (sig) {
    return {
      id,
      name: doneness === 'raw' ? `半生不熟的${sig.name}` : sig.name,
      subtitle:
        doneness === 'raw'
          ? '還來不及攪拌均勻就急著端上桌了！'
          : sig.subtitle,
      isSignature: true,
      isMutation: Boolean(sig.isMutation),
      isFailed: doneness === 'raw',
      potionBoosted,
      ingredients: sorted,
      primaryHex: sig.primaryHex,
      secondaryHex: sig.secondaryHex,
      emissiveHex: potionBoosted === 'rainbow_dust' ? 0xf472b6 : sig.emissiveHex,
      shape: sig.shape,
      effect: sig.effect,
      scale: (sig.scale ?? 1.0) * scaleMult,
    };
  }

  const [a, b, c] = sorted;
  const metaA = INGREDIENTS[a];
  const metaB = INGREDIENTS[b];
  const metaC = INGREDIENTS[c];

  const hasElectric = sorted.includes('aa_battery');
  const hasFire = sorted.includes('flame_chili');
  const hasJelly = sorted.includes('jelly_eyeball');
  const hasMint = sorted.includes('toothpaste');
  const hasWorm = sorted.includes('worm_can');

  // AA Battery doubles mutation probability!
  const isMutation =
    (hasElectric && (hasMint || hasWorm || hasJelly)) ||
    (hasMint && hasWorm);

  let shape: DishShapeType = 'cauldron_soup';
  let effect: DishEffectType = 'bubbles';

  if (isMutation) {
    shape = 'mosaic_cube';
    effect = 'mosaic';
  } else if (hasFire && hasElectric) {
    shape = 'spark_ramen';
    effect = 'electric';
  } else if (hasFire && sorted.includes('devil_fruit')) {
    shape = 'volcano_stew';
    effect = 'fire';
  } else if (hasJelly && !hasFire) {
    shape = 'jelly_pudding';
    effect = 'bouncy';
  } else if (hasWorm && sorted.includes('tentacle_fruit')) {
    shape = 'skewer_platter';
    effect = 'toxic';
  } else if (hasElectric) {
    shape = 'spark_ramen';
    effect = 'electric';
  } else if (hasFire) {
    shape = 'volcano_stew';
    effect = 'fire';
  } else if (sorted.includes('crystal_mushroom')) {
    shape = 'cauldron_soup';
    effect = 'mystic';
  }

  const hash = id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const adj1 = ADJECTIVES[a][hash % 3];
  const adj2 = ADJECTIVES[c][(hash + 1) % 3];
  const noun = DISH_NOUNS[shape];
  const baseName = isMutation ? `${adj1}${noun}` : `${adj1}${adj2}${noun}`;

  const primaryHex = blendHex(metaA.soupHex, metaB.soupHex, metaC.soupHex);
  const secondaryHex = metaB.soupHex;
  const emissiveHex =
    potionBoosted === 'rainbow_dust'
      ? 0xf472b6
      : isMutation
        ? 0xd946ef
        : hasFire
          ? 0xff4500
          : hasElectric
            ? 0xfacc15
            : metaA.soupHex;

  return {
    id,
    name: doneness === 'raw' ? `半生不熟的${baseName}` : baseName,
    subtitle:
      doneness === 'raw'
        ? '食材還沒完全融合，吃起來生生的！'
        : isMutation
          ? '高壓電催化未知突變，料理還會自己跳動！'
          : `由 ${metaA.name}、${metaB.name} 與 ${metaC.name} 熬製的特調`,
    isSignature: false,
    isMutation,
    isFailed: doneness === 'raw',
    potionBoosted,
    ingredients: sorted,
    primaryHex,
    secondaryHex,
    emissiveHex,
    shape,
    effect,
    scale: (isMutation ? 1.08 : 1.0) * scaleMult,
  };
}

export function evaluateShiftDish(
  dish: DishSpec,
  order: OrderSpec,
  doneness: DonenessZone,
  comboMultiplier: number,
  isRush: boolean,
): TasteEvaluation {
  const monster = MONSTERS[order.monsterId];
  const ingredients = dish.ingredients;

  let orderMatchCount = 0;
  if (!order.isMystery && order.cravings.length > 0) {
    const pool = [...ingredients];
    for (const wanted of order.cravings) {
      const idx = pool.indexOf(wanted);
      if (idx !== -1) {
        orderMatchCount++;
        pool.splice(idx, 1);
      }
    }
  }

  const forbiddenHitCount = ingredients.filter((ing) => monster.forbidden.includes(ing)).length;
  const likedCount = ingredients.filter((ing) => monster.likes.includes(ing)).length;
  const potionMult = dish.potionBoosted ? 2 : 1;
  const rushMult = isRush ? 2 : 1;

  // 1. Failure check: Burnt, Raw, or Forbidden violation!
  const isStrictCriticFail =
    order.monsterId === 'octopus_chef' && doneness !== 'perfect' && !isRush;
  const isForbiddenViolation =
    forbiddenHitCount > 0 && (order.monsterId === 'treant' || orderMatchCount === 0);

  if (doneness === 'burnt' || doneness === 'raw' || isStrictCriticFail || (isForbiddenViolation && !isRush)) {
    const basePenalty = 150;
    const totalPenalty = -Math.min(300, basePenalty * potionMult);
    let reaction: MonsterReactionType = 'eyeroll';
    if (order.monsterId === 'treant' && (ingredients.includes('aa_battery') || ingredients.includes('flame_chili'))) {
      reaction = 'shock';
    } else if (ingredients.includes('flame_chili') || doneness === 'burnt') {
      reaction = 'fire';
    } else if (ingredients.includes('toothpaste') || order.monsterId === 'treant') {
      reaction = 'petrify';
    }

    let comment = '「這道料理根本是暗黑武器吧！我要去掛急診了！」';
    if (doneness === 'burnt') comment = '「整碗燒成黑炭啦！賠我牙齒醫藥費！」';
    else if (doneness === 'raw') comment = '「這還是生的吧？在嘴裡亂動啊！」';
    else if (order.monsterId === 'treant') comment = '「我的樹皮枯萎了！竟然給樹精吃禁忌原料！」';
    else if (order.monsterId === 'octopus_chef') comment = '「火候完全不及格！身為美食評論家不能接受！」';

    return {
      success: false,
      stars: 1,
      moneyDelta: totalPenalty,
      comboApplied: 1.0,
      doneness,
      reaction,
      comment,
      orderMatchCount,
      isMistake: true,
    };
  }

  // 2. Success! Calculate base revenue + Octopus/Potion/Combo/Rush multipliers
  let basePay = 160;
  if (doneness === 'perfect') basePay += 110;
  if (dish.isSignature) basePay += 100;
  if (dish.isMutation) basePay += 90;
  basePay += orderMatchCount * 45 + likedCount * 25;
  basePay = Math.max(150, Math.min(500, basePay));

  const criticDouble = order.monsterId === 'octopus_chef' && doneness === 'perfect' ? 2 : 1;
  const totalRevenue = Math.round(basePay * criticDouble * potionMult * comboMultiplier * rushMult);

  let stars = 3;
  if (doneness === 'perfect') stars += 1;
  if (dish.isSignature || dish.isMutation || orderMatchCount >= 2) stars += 1;
  stars = Math.min(5, stars);

  let reaction: MonsterReactionType = 'love';
  if (ingredients.includes('flame_chili') && order.monsterId !== 'treant') reaction = 'fire';
  else if (ingredients.includes('aa_battery') && order.monsterId === 'purple_fuzz') reaction = 'shock';

  const rareHint =
    order.monsterId === 'octopus_chef' && doneness === 'perfect'
      ? RARE_HINTS[Math.floor(Math.random() * RARE_HINTS.length)]
      : undefined;

  const comment =
    order.monsterId === 'octopus_chef'
      ? `「完美的火候！這道『${dish.name}』值得雙倍金幣！」`
      : order.monsterId === 'purple_fuzz'
        ? `「超夠味！『${dish.name}』讓我三隻眼睛都亮起來！」`
        : `「純淨又奇幻的滋味…『${dish.name}』滋潤了我的樹根！」`;

  return {
    success: true,
    stars,
    moneyDelta: totalRevenue,
    comboApplied: comboMultiplier,
    doneness,
    reaction,
    comment,
    rareHint,
    orderMatchCount,
    isMistake: false,
  };
}

export function generateOrder(orderIndex: number): OrderSpec {
  const monsterId = MONSTER_ORDER[orderIndex % MONSTER_ORDER.length];
  const monster = MONSTERS[monsterId];

  if (orderIndex > 0 && orderIndex % 4 === 3) {
    return {
      monsterId,
      cravings: [],
      isMystery: true,
    };
  }

  const allIds = Object.keys(INGREDIENTS) as IngredientId[];
  // Avoid requesting monster's own forbidden items
  const safePool = allIds.filter((id) => !monster.forbidden.includes(id));
  const weighted = [...monster.likes, ...monster.likes, ...safePool];
  const cravings: IngredientId[] = [];
  const count = orderIndex === 0 ? 2 : 3;

  while (cravings.length < count) {
    const pick = weighted[Math.floor(Math.random() * weighted.length)];
    if (!cravings.includes(pick)) {
      cravings.push(pick);
    }
  }

  return {
    monsterId,
    cravings,
    isMystery: false,
  };
}
