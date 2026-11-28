/**
 * Pure game rules, enemy archetypes, chamber generation, crafting logic,
 * web destruction, and chest loot algorithms for Catacombs.
 * Decoupled from DOM and Three.js for deterministic fast unit testing.
 */

export interface InventoryItem {
  id: string;
  name: string;
  count: number;
  type: 'material' | 'relic' | 'consumable';
  description: string;
  rarity: 'common' | 'rare' | 'epic';
}

export interface CraftingRecipe {
  id: string;
  name: string;
  description: string;
  ingredients: { itemId: string; count: number }[];
  resultType: 'suit' | 'weapon' | 'consumable' | 'passive';
  resultId: string;
  duration?: number;
  icon: string;
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  biomatter: number;
  maxBiomatter: number;
  level: number;
  xp: number;
  attackPower: number;
  defense: number;
  speed: number;
  activeForm: 'larva' | 'bone_mech' | 'spectral_chrysalis';
  formTimeLeft: number;
  equippedGear: string[];
}

export type EnemyType =
  // Souls based on dying emotion
  | 'soul_vengeful'   // Fire / red orbs, aggressive
  | 'soul_sorrowful'  // Blue weeping frost pulses, slowing
  | 'soul_frenzied'   // Electric violet teleporting dash
  | 'soul_serene'     // Golden aura, radiates healing or holy bursts
  // Arachnids & subterranean predators
  | 'spider_grave'    // Scuttling biter
  | 'spider_weaver'   // Spins webs that trap player
  | 'scorpion'        // Armored pincers & stinger thrust
  | 'glowworm'        // Bioluminescent lurker in dark rooms
  // Skeletons
  | 'skel_swordsman'  // Melee blade & shield
  | 'skel_archer'     // Long-range bone sniper
  | 'skel_mage'       // Witch/Lich with dark purple magic volleys
  | 'skel_juggernaut' // Heavily plated tomb guardian
  // Bosses
  | 'boss_goliath'     // The Ossuary Goliath (Bone colossus)
  | 'boss_dreadbat'    // Vesper the Flayed Monarch (Giant flying dreadbat)
  | 'boss_olm'         // The Abyssal Olm (Blind pond-diving magical amphibian)
  | 'boss_velvet_worm';// The Great Velvet Worm (Multi-segment constrictor)

export type ChamberType =
  | 'standard'
  | 'dark_abyss'     // Pitch dark, player torch radius, glowworms
  | 'flooded_grotto'  // Leaking ceilings, waterfalls, ponds for Olm
  | 'fungal_bloom'    // Glowing mushrooms, bioluminescent spores
  | 'ossuary_maze'    // Dense labyrinth of bone passages
  | 'armory'
  | 'boss';

export interface EnemyEntity {
  id: string;
  type: EnemyType;
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  isDead: boolean;
  isDevoured: boolean;
  drops: { itemId: string; count: number }[];
  soulValue: number;
}

export interface WebEntity {
  id: string;
  x: number;
  z: number;
  radius: number;
  hp: number;
  isDestroyed: boolean;
}

export interface ChestEntity {
  id: string;
  x: number;
  z: number;
  isOpened: boolean;
  loot: { itemId: string; count: number }[];
  loreId?: string;
}

export interface ChamberData {
  id: string;
  chamberNumber: number;
  type: ChamberType;
  isCleared: boolean;
  doors: { north: boolean; south: boolean; east: boolean; west: boolean };
  unlockedDoors: { north: boolean; south: boolean; east: boolean; west: boolean };
  enemyIds: string[];
}

export interface MetaProgressionState {
  soulEssence: number;
  unlockedTraits: string[];
  totalRuns: number;
  highestChamber: number;
  totalEnemiesDevoured: number;
  discoveredLoreIds: string[];
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'recipe_bone_mech',
    name: 'Ossature Exosuit (Bone Robot Suit)',
    description: 'Assemble an articulated mechanical bipedal robot suit out of ancient warrior bones, iron rivets, and clockwork gears. Increases armor dramatically, enables bone-crushing ground slam and bone missiles.',
    ingredients: [
      { itemId: 'bone_fragment', count: 4 },
      { itemId: 'ancient_gear', count: 2 },
      { itemId: 'tomb_iron', count: 1 },
    ],
    resultType: 'suit',
    resultId: 'bone_mech',
    duration: 35,
    icon: 'robot',
  },
  {
    id: 'recipe_acid_glands',
    name: 'Corrosive Acid Glands',
    description: 'Synthesize concentrated venom glands to spit caustic biological acid across the chamber. Highly effective at dissolving spider webs and armored foes.',
    ingredients: [
      { itemId: 'spider_silk', count: 2 },
      { itemId: 'soul_ichor', count: 2 },
    ],
    resultType: 'weapon',
    resultId: 'acid_spit',
    icon: 'droplet',
  },
  {
    id: 'recipe_bioluminescent_bulb',
    name: 'Bioluminescent Sensor Bulb',
    description: 'Graft a glowing phantom bulb to your dorsal segment. Illuminates dark chambers, reveals invisible souls, and pierces pitch black abysses.',
    ingredients: [
      { itemId: 'soul_ichor', count: 3 },
      { itemId: 'bone_fragment', count: 1 },
    ],
    resultType: 'passive',
    resultId: 'bio_bulb',
    icon: 'lightbulb',
  },
  {
    id: 'recipe_chitin_shield',
    name: 'Hardened Chitin Carapace',
    description: 'Fuse hardened shell layers to absorb up to 50 incoming damage before fracturing.',
    ingredients: [
      { itemId: 'chitin_plate', count: 3 },
      { itemId: 'sinew', count: 2 },
    ],
    resultType: 'passive',
    resultId: 'chitin_shield',
    icon: 'shield',
  },
  {
    id: 'recipe_vitality_elixir',
    name: 'Marrow Nutrient Mash',
    description: 'Concentrated biomass brew that instantly recovers 45 HP and 30 Biomatter.',
    ingredients: [
      { itemId: 'bone_fragment', count: 2 },
      { itemId: 'soul_ichor', count: 1 },
    ],
    resultType: 'consumable',
    resultId: 'marrow_mash',
    icon: 'flask',
  },
];

export const META_TRAITS = [
  {
    id: 'trait_marrow_feast',
    name: 'Insatiable Appetite',
    description: 'Devouring fallen enemies restores +50% more health and biomatter.',
    cost: 15,
  },
  {
    id: 'trait_necrotic_brood',
    name: 'Necrotic Brood Host',
    description: 'Devouring a corpse has a 40% chance to hatch a friendly mini-larva minion that attacks nearby foes.',
    cost: 30,
  },
  {
    id: 'trait_ancestral_echo',
    name: 'Parental Scent',
    description: 'Reveals the direction to parent clues and chamber exits on the radar.',
    cost: 25,
  },
  {
    id: 'trait_clockwork_scavenger',
    name: 'Mechanized Heritage',
    description: 'Start every run with 2 Bone Fragments and 1 Ancient Gear already in your inventory.',
    cost: 35,
  },
  {
    id: 'trait_spectral_chrysalis',
    name: 'Chrysalis Rebirth',
    description: 'Upon taking fatal damage, encase in a hardened pupa for 3 seconds, emerging with 50% HP (once per run).',
    cost: 60,
  },
];

/**
 * Checks if inventory contains required ingredients
 */
export function canCraftRecipe(inventory: Record<string, number>, recipe: CraftingRecipe): boolean {
  for (const ing of recipe.ingredients) {
    const current = inventory[ing.itemId] || 0;
    if (current < ing.count) return false;
  }
  return true;
}

/**
 * Crafts an item, deducting ingredients from inventory
 */
export function craftRecipe(
  inventory: Record<string, number>,
  recipe: CraftingRecipe
): { success: boolean; newInventory: Record<string, number>; error?: string } {
  if (!canCraftRecipe(inventory, recipe)) {
    return { success: false, newInventory: inventory, error: 'Insufficient materials' };
  }

  const updated = { ...inventory };
  for (const ing of recipe.ingredients) {
    updated[ing.itemId] = (updated[ing.itemId] || 0) - ing.count;
    if (updated[ing.itemId] <= 0) {
      delete updated[ing.itemId];
    }
  }

  return { success: true, newInventory: updated };
}

/**
 * Devouring a defeated enemy restores player vitality, grants biomatter, and collects drops.
 */
export function devourEnemy(
  player: PlayerStats,
  enemy: EnemyEntity,
  unlockedTraits: string[] = []
): {
  updatedPlayer: PlayerStats;
  drops: { itemId: string; count: number }[];
  soulEssenceGained: number;
  spawnedMinion: boolean;
} {
  if (!enemy.isDead || enemy.isDevoured) {
    return { updatedPlayer: player, drops: [], soulEssenceGained: 0, spawnedMinion: false };
  }

  const hasMarrowFeast = unlockedTraits.includes('trait_marrow_feast');
  const bonusMultiplier = hasMarrowFeast ? 1.5 : 1.0;

  // Health and biomatter recovery based on enemy tier
  let hpRestored = Math.round(18 * bonusMultiplier);
  let biomatterRestored = Math.round(25 * bonusMultiplier);

  if (enemy.type.startsWith('boss_')) {
    hpRestored = Math.round(60 * bonusMultiplier);
    biomatterRestored = Math.round(75 * bonusMultiplier);
  } else if (enemy.type === 'skel_juggernaut' || enemy.type === 'scorpion') {
    hpRestored = Math.round(25 * bonusMultiplier);
    biomatterRestored = Math.round(35 * bonusMultiplier);
  }

  const newHp = Math.min(player.maxHp, player.hp + hpRestored);
  const newBiomatter = Math.min(player.maxBiomatter, player.biomatter + biomatterRestored);

  // Check XP and level up
  let newXp = player.xp + (enemy.type.startsWith('boss_') ? 60 : 15);
  let newLevel = player.level;
  let newMaxHp = player.maxHp;
  let newAtk = player.attackPower;

  if (newXp >= newLevel * 40) {
    newXp -= newLevel * 40;
    newLevel += 1;
    newMaxHp += 10;
    newAtk += 2;
  }

  const updatedPlayer: PlayerStats = {
    ...player,
    hp: newHp,
    maxHp: newMaxHp,
    biomatter: newBiomatter,
    xp: newXp,
    level: newLevel,
    attackPower: newAtk,
  };

  const hasNecroticBrood = unlockedTraits.includes('trait_necrotic_brood');
  const spawnedMinion = hasNecroticBrood && Math.random() < 0.4;

  return {
    updatedPlayer,
    drops: [...enemy.drops],
    soulEssenceGained: enemy.soulValue || 1,
    spawnedMinion,
  };
}

/**
 * Computes damage dealt after considering defenses and forms
 */
export function calculateDamage(
  attackerAtk: number,
  defenderDef: number,
  isBoneMech: boolean = false,
  isCrit: boolean = false
): number {
  let base = Math.max(1, attackerAtk - defenderDef * 0.4);
  if (isBoneMech) {
    base *= 2.2;
  }
  if (isCrit) {
    base *= 1.75;
  }
  return Math.round(base);
}

/**
 * Chamber clear validator
 */
export function checkChamberCleared(enemies: { isDead: boolean }[]): boolean {
  if (enemies.length === 0) return true;
  return enemies.every(e => e.isDead);
}

/**
 * Checks if player is currently trapped/slowed by a spider web
 */
export function isPlayerTrappedInWeb(px: number, pz: number, webs: WebEntity[]): boolean {
  for (const w of webs) {
    if (!w.isDestroyed) {
      const distSq = (px - w.x) * (px - w.x) + (pz - w.z) * (pz - w.z);
      if (distSq <= w.radius * w.radius) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Destroys or damages a web when hit by acid spit or bone mech attacks
 */
export function damageWebWithAttack(
  web: WebEntity,
  attackType: 'acid' | 'mech_slam' | 'bone_missile' | 'mandible'
): { destroyed: boolean; damageDealt: number } {
  if (web.isDestroyed) return { destroyed: true, damageDealt: 0 };

  // Acid melts webs instantly
  const damage = attackType === 'acid' ? 50 : attackType === 'mech_slam' ? 40 : 15;
  web.hp -= damage;
  if (web.hp <= 0) {
    web.isDestroyed = true;
    return { destroyed: true, damageDealt: damage };
  }
  return { destroyed: false, damageDealt: damage };
}

/**
 * Generates chest loot table based on chamber depth and type
 */
export function generateChestLoot(chamberNum: number, chamberType: ChamberType): { itemId: string; count: number }[] {
  const loot: { itemId: string; count: number }[] = [];
  loot.push({ itemId: 'bone_fragment', count: 2 + Math.floor(Math.random() * 3) });
  loot.push({ itemId: 'soul_ichor', count: 1 + Math.floor(Math.random() * 2) });

  if (chamberType === 'armory' || Math.random() < 0.6) {
    loot.push({ itemId: 'ancient_gear', count: 1 + Math.floor(Math.random() * 2) });
  }

  if (chamberType === 'armory' || chamberNum >= 2) {
    loot.push({ itemId: 'tomb_iron', count: 1 + (chamberNum >= 4 ? 1 : 0) });
  }

  if (Math.random() < 0.5) {
    loot.push({ itemId: 'chitin_plate', count: 2 });
  }

  return loot;
}

/**
 * Creates starter player state
 */
export function createInitialPlayer(unlockedTraits: string[] = []): PlayerStats {
  const hasChitin = unlockedTraits.includes('trait_clockwork_scavenger');
  return {
    hp: 100,
    maxHp: 100,
    biomatter: 25,
    maxBiomatter: 100,
    level: 1,
    xp: 0,
    attackPower: 15,
    defense: hasChitin ? 4 : 2,
    speed: 5.5,
    activeForm: 'larva',
    formTimeLeft: 0,
    equippedGear: [],
  };
}

/**
 * Status Effects System:
 * - poison: 4 damage every 0.6s
 * - burn: 6 damage every 0.5s
 * - paralysis: 60% speed reduction and disabled dash
 * - sleep: immobilizes player and cancels actions until duration ends or damaged
 */
export type StatusEffectType = 'poison' | 'burn' | 'paralysis' | 'sleep';

export interface ActiveStatusEffect {
  type: StatusEffectType;
  duration: number;
  tickTimer: number;
  sourceName: string;
}

export function applyStatusEffect(
  currentEffects: ActiveStatusEffect[],
  newEffect: StatusEffectType,
  duration: number,
  sourceName: string
): ActiveStatusEffect[] {
  const existing = currentEffects.find(e => e.type === newEffect);
  if (existing) {
    existing.duration = Math.max(existing.duration, duration);
    return [...currentEffects];
  }
  return [...currentEffects, { type: newEffect, duration, tickTimer: 0.5, sourceName }];
}

export function updateStatusEffects(
  effects: ActiveStatusEffect[],
  dt: number
): {
  remainingEffects: ActiveStatusEffect[];
  damageToDeal: number;
  speedMultiplier: number;
  canAct: boolean;
  canDash: boolean;
  effectTriggers: StatusEffectType[];
} {
  let damageToDeal = 0;
  let speedMultiplier = 1.0;
  let canAct = true;
  let canDash = true;
  const remainingEffects: ActiveStatusEffect[] = [];
  const effectTriggers: StatusEffectType[] = [];

  for (const eff of effects) {
    eff.duration -= dt;
    eff.tickTimer -= dt;

    if (eff.type === 'poison') {
      if (eff.tickTimer <= 0) {
        damageToDeal += 4;
        eff.tickTimer = 0.6;
        effectTriggers.push('poison');
      }
    } else if (eff.type === 'burn') {
      if (eff.tickTimer <= 0) {
        damageToDeal += 6;
        eff.tickTimer = 0.5;
        effectTriggers.push('burn');
      }
    } else if (eff.type === 'paralysis') {
      speedMultiplier = Math.min(speedMultiplier, 0.4);
      canDash = false;
    } else if (eff.type === 'sleep') {
      canAct = false;
      canDash = false;
      speedMultiplier = 0.0;
    }

    if (eff.duration > 0) {
      remainingEffects.push(eff);
    }
  }

  return {
    remainingEffects,
    damageToDeal,
    speedMultiplier,
    canAct,
    canDash,
    effectTriggers,
  };
}

/**
 * Enemy Stagger System:
 * Enemies build stagger when struck by powerful attacks (Mandible bite: 15, Bone Mech slam: 45, Acid Spit: 20).
 * Upon reaching max stagger, enemy enters 'staggered' state, stopping actions and taking 1.5x critical damage.
 */
export interface StaggerState {
  currentStagger: number;
  maxStagger: number;
  isStaggered: boolean;
  staggerTimer: number;
}

export function calculateStaggerThreshold(enemyType: EnemyType, chamberNum: number): number {
  if (enemyType.startsWith('boss_')) return 110 + chamberNum * 8;
  if (enemyType === 'skel_juggernaut') return 65 + chamberNum * 4;
  if (enemyType === 'scorpion' || enemyType === 'spider_weaver') return 45 + chamberNum * 3;
  return 30 + chamberNum * 2;
}

export function applyStaggerDamage(
  state: StaggerState,
  staggerAmount: number,
  staggerDuration: number = 2.0
): { updatedState: StaggerState; justStaggered: boolean } {
  if (state.isStaggered) {
    return { updatedState: state, justStaggered: false };
  }

  const nextStagger = state.currentStagger + staggerAmount;
  if (nextStagger >= state.maxStagger) {
    return {
      updatedState: {
        ...state,
        currentStagger: state.maxStagger,
        isStaggered: true,
        staggerTimer: staggerDuration,
      },
      justStaggered: true,
    };
  }

  return {
    updatedState: {
      ...state,
      currentStagger: nextStagger,
    },
    justStaggered: false,
  };
}

export function updateStagger(
  state: StaggerState,
  dt: number,
  decayRate: number = 8
): StaggerState {
  if (state.isStaggered) {
    const nextTimer = state.staggerTimer - dt;
    if (nextTimer <= 0) {
      return {
        ...state,
        isStaggered: false,
        staggerTimer: 0,
        currentStagger: 0,
      };
    }
    return {
      ...state,
      staggerTimer: nextTimer,
    };
  }

  const nextStagger = Math.max(0, state.currentStagger - decayRate * dt);
  return {
    ...state,
    currentStagger: nextStagger,
  };
}

/**
 * Adaptive Difficulty & Playstyle Profiling
 */
export type PlaystyleArchetype = 'balanced' | 'melee_brawler' | 'ranged_kiter' | 'dash_skirmisher' | 'mech_juggernaut';

export interface PlayerPlaystyleProfile {
  meleeAttacks: number;
  rangedAcidShots: number;
  dashes: number;
  mechSeconds: number;
}

export function createInitialPlaystyleProfile(): PlayerPlaystyleProfile {
  return {
    meleeAttacks: 0,
    rangedAcidShots: 0,
    dashes: 0,
    mechSeconds: 0,
  };
}

export function classifyPlaystyle(profile: PlayerPlaystyleProfile): PlaystyleArchetype {
  if (profile.mechSeconds >= 12) {
    return 'mech_juggernaut';
  }
  const totalActions = profile.meleeAttacks + profile.rangedAcidShots + profile.dashes;
  if (totalActions < 5) return 'balanced';

  if (profile.rangedAcidShots > profile.meleeAttacks * 1.15 && profile.rangedAcidShots >= 4) {
    return 'ranged_kiter';
  }
  if (profile.dashes > (profile.meleeAttacks + profile.rangedAcidShots) * 0.55 && profile.dashes >= 5) {
    return 'dash_skirmisher';
  }
  if (profile.meleeAttacks >= profile.rangedAcidShots * 1.4 && profile.meleeAttacks >= 4) {
    return 'melee_brawler';
  }
  return 'balanced';
}

export function calculatePlayerPowerLevel(
  player: PlayerStats,
  chamberNum: number,
  unlockedTraits: string[]
): number {
  const levelScore = (player.level - 1) * 1.2;
  const atkScore = Math.max(0, player.attackPower - 15) * 0.15;
  const traitScore = unlockedTraits.length * 0.7;
  const mechBonus = player.activeForm === 'bone_mech' ? 2.5 : 0;
  const depthScore = (chamberNum - 1) * 0.65;
  return Number((1 + levelScore + atkScore + traitScore + mechBonus + depthScore).toFixed(2));
}

export function computeEliteSpawnCount(chamberNum: number, playerPower: number): number {
  if (chamberNum % 5 === 0) return 0; // Boss room
  if (chamberNum === 1 && playerPower < 2.2) return 0;
  if (playerPower >= 5.5 || chamberNum >= 6) return 3;
  if (playerPower >= 3.2 || chamberNum >= 3) return 2;
  return 1;
}

/**
 * Environmental Hazards (beyond spider webs)
 */
export type HazardType = 'acid_vent' | 'bone_spikes' | 'necrotic_rune';

export interface HazardEntity {
  id: string;
  type: HazardType;
  x: number;
  z: number;
  radius: number;
  state: 'idle' | 'telegraph' | 'active' | 'cooldown';
  timer: number;
  isDestroyed?: boolean;
}

export interface AABB2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Pure 2-pass Circle-to-AABB collision solver to keep players and enemies
 * from ever getting stuck inside walls.
 */
export function resolveCircleWallCollision(
  posX: number,
  posZ: number,
  radius: number,
  walls: AABB2D[]
): { x: number; z: number } {
  let nextX = posX;
  let nextZ = posZ;

  for (let pass = 0; pass < 2; pass++) {
    for (const wall of walls) {
      const closestX = Math.max(wall.minX, Math.min(nextX, wall.maxX));
      const closestZ = Math.max(wall.minZ, Math.min(nextZ, wall.maxZ));
      const dx = nextX - closestX;
      const dz = nextZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          nextX += (dx / dist) * overlap;
          nextZ += (dz / dist) * overlap;
        } else {
          // Entity center is inside wall: push out to nearest edge
          const leftDist = nextX - wall.minX;
          const rightDist = wall.maxX - nextX;
          const topDist = nextZ - wall.minZ;
          const bottomDist = wall.maxZ - nextZ;
          const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);
          if (minDist === leftDist) nextX = wall.minX - radius;
          else if (minDist === rightDist) nextX = wall.maxX + radius;
          else if (minDist === topDist) nextZ = wall.minZ - radius;
          else nextZ = wall.maxZ + radius;
        }
      }
    }
  }

  return { x: nextX, z: nextZ };
}

