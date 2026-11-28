/**
 * Bestiary Catalog & Encounter Tracking for Catacombs.
 * Documents all 16 enemy archetypes (Souls, Arachnids, Skeletons, Chamber Sovereigns),
 * their combat behaviors, status afflictions, stagger thresholds, habitats, and weaknesses.
 * Decoupled from DOM/Three.js for unit testing.
 */

import { EnemyType, StatusEffectType, calculateStaggerThreshold } from './rules.ts';

export type BestiaryCategory = 'souls' | 'arachnids' | 'skeletons' | 'bosses';

export interface BestiaryEntry {
  id: EnemyType;
  name: string;
  title: string;
  category: BestiaryCategory;
  dangerRating: 1 | 2 | 3 | 4 | 5;
  combatRole: 'Melee' | 'Ranged' | 'Spellcaster' | 'Trapper' | 'Sovereign';
  habitats: string[];
  afflictions: StatusEffectType[];
  baseHp: number;
  baseAttack: number;
  staggerThreshold: number;
  drops: string[];
  tactics: string;
  description: string;
  accentColor: string;
}

export const BESTIARY_ENTRIES: BestiaryEntry[] = [
  // 1. Restless Souls
  {
    id: 'soul_vengeful',
    name: 'Vengeful Soul',
    title: 'Ember of Betrayal',
    category: 'souls',
    dangerRating: 2,
    combatRole: 'Ranged',
    habitats: ['Ossuary Labyrinth', 'The Sunken Crypts'],
    afflictions: [],
    baseHp: 35,
    baseAttack: 14,
    staggerThreshold: calculateStaggerThreshold('soul_vengeful', 1),
    drops: ['Soul Ichor'],
    tactics: 'Charges crimson spirit orbs with a 0.75s flare telegraph. Fire Acid Spit [Q] mid-flight to dissolve its orb.',
    description: 'Bound to the stones by furious regret, this crimson phantom drifts across rubble and hurls condensed spectral fire at living intruders.',
    accentColor: '#ef4444',
  },
  {
    id: 'soul_sorrowful',
    name: 'Sorrowful Soul',
    title: 'Weeping Shade',
    category: 'souls',
    dangerRating: 3,
    combatRole: 'Ranged',
    habitats: ['Flooded Grotto'],
    afflictions: ['sleep'],
    baseHp: 35,
    baseAttack: 14,
    staggerThreshold: calculateStaggerThreshold('soul_sorrowful', 1),
    drops: ['Soul Ichor'],
    tactics: 'Inflicts Sleep for 2.0s on hit, halting movement until woken by damage or timeout. Dash sideways during its cyan windup.',
    description: 'A melancholic apparition steeped in cavern dampness. Its chilling laments seep into larval ganglia, inducing sudden catatonic slumber.',
    accentColor: '#38bdf8',
  },
  {
    id: 'soul_frenzied',
    name: 'Frenzied Soul',
    title: 'Static Phantasm',
    category: 'souls',
    dangerRating: 3,
    combatRole: 'Spellcaster',
    habitats: ['The Dark Abyss'],
    afflictions: ['paralysis'],
    baseHp: 35,
    baseAttack: 14,
    staggerThreshold: calculateStaggerThreshold('soul_frenzied', 1),
    drops: ['Soul Ichor'],
    tactics: 'Fires violet magic bolts that inflict Paralysis (-60% speed, locks Dash). Stagger rapidly with Mandible Bite.',
    description: 'Fractured by madness in pitch-black shafts, this erratic spirit crackles with nerve-numbing violet discharges.',
    accentColor: '#a855f7',
  },
  {
    id: 'soul_serene',
    name: 'Serene Soul',
    title: 'Golden Remnant',
    category: 'souls',
    dangerRating: 2,
    combatRole: 'Ranged',
    habitats: ['Fungal Bloom'],
    afflictions: ['sleep'],
    baseHp: 35,
    baseAttack: 14,
    staggerThreshold: calculateStaggerThreshold('soul_serene', 1),
    drops: ['Soul Ichor'],
    tactics: 'Projects hypnotic golden orbs capable of inducing Sleep. Intercept projectiles with Acid Spit or rush between cooldowns.',
    description: 'Unlike its wrathful kin, this tranquil spirit died in quiet acceptance—yet its narcotic radiance still lulls wandering predators to sleep.',
    accentColor: '#facc15',
  },

  // 2. Arachnids & Subterranean Predators
  {
    id: 'spider_grave',
    name: 'Grave Spider',
    title: 'Chitin Scuttler',
    category: 'arachnids',
    dangerRating: 2,
    combatRole: 'Melee',
    habitats: ['Ossuary Labyrinth', 'The Sunken Crypts'],
    afflictions: [],
    baseHp: 42,
    baseAttack: 10,
    staggerThreshold: calculateStaggerThreshold('spider_grave', 1),
    drops: ['Spider Silk', 'Chitin Plate'],
    tactics: 'Fast melee pursuer with low posture. Two Mandible Bites or a single Acid Spit easily stun it for critical damage.',
    description: 'Pale-eyed arachnid that nests inside shattered ribcages. Relentlessly sprints down scent trails through narrow corridors.',
    accentColor: '#9ca3af',
  },
  {
    id: 'spider_weaver',
    name: 'Weaver Spider',
    title: 'Loom of the Deep',
    category: 'arachnids',
    dangerRating: 3,
    combatRole: 'Trapper',
    habitats: ['Flooded Grotto', 'Fungal Bloom'],
    afflictions: ['poison'],
    baseHp: 42,
    baseAttack: 10,
    staggerThreshold: calculateStaggerThreshold('spider_weaver', 1),
    drops: ['Spider Silk', 'Chitin Plate'],
    tactics: 'Coats floors in sticky webs (-60% speed) and injects 4s Poison on bite. Melt webs cleanly with Acid Spit [Q] or Bone Mech slam.',
    description: 'Emerald-tinted brood-spinner whose silk snares prey across choke points before delivering necrotic venom.',
    accentColor: '#22c55e',
  },
  {
    id: 'scorpion',
    name: 'Venomous Scorpion',
    title: 'Armored Stinger',
    category: 'arachnids',
    dangerRating: 3,
    combatRole: 'Melee',
    habitats: ['Flooded Grotto'],
    afflictions: ['poison'],
    baseHp: 56,
    baseAttack: 16,
    staggerThreshold: calculateStaggerThreshold('scorpion', 1),
    drops: ['Chitin Plate', 'Sinew'],
    tactics: 'High armor and poison stinger. Bait its windup, dash clear, and focus posture damage to trigger a 1.5x critical stagger.',
    description: 'Plated cave arachnid armed with crushing pincers and a dripping emerald telson. Tough carapace rewards devouring for heavy biomatter.',
    accentColor: '#84cc16',
  },
  {
    id: 'glowworm',
    name: 'Abyssal Glowworm',
    title: 'Lantern Lurker',
    category: 'arachnids',
    dangerRating: 2,
    combatRole: 'Melee',
    habitats: ['The Dark Abyss'],
    afflictions: ['paralysis'],
    baseHp: 30,
    baseAttack: 6,
    staggerThreshold: calculateStaggerThreshold('glowworm', 1),
    drops: ['Soul Ichor'],
    tactics: 'Visible in pitch darkness by its cyan glow, but inflicts Paralysis on contact. Strike decisively before its shock locks your Dash.',
    description: 'Bioluminescent subterranean grub thriving where torches fail. Its caustic nerve secretions numb fleeing prey.',
    accentColor: '#2dd4bf',
  },

  // 3. Skeletal Guardians
  {
    id: 'skel_swordsman',
    name: 'Crypt Swordsman',
    title: 'Oathbound Sentinel',
    category: 'skeletons',
    dangerRating: 2,
    combatRole: 'Melee',
    habitats: ['Ossuary Labyrinth', 'The Sunken Crypts'],
    afflictions: [],
    baseHp: 52,
    baseAttack: 12,
    staggerThreshold: calculateStaggerThreshold('skel_swordsman', 1),
    drops: ['Bone Fragment', 'Ancient Gear'],
    tactics: 'Balanced melee fighter. Predictable swing telegraph lets you weave in Mandible Bites and harvest Bone Fragments for the Exosuit.',
    description: 'Ancient tomb watchman animated by lingering curse-threads. Still clutches rusted iron blades in marrowless fingers.',
    accentColor: '#d6d3d1',
  },
  {
    id: 'skel_archer',
    name: 'Crypt Archer',
    title: 'Ossuary Marksman',
    category: 'skeletons',
    dangerRating: 3,
    combatRole: 'Ranged',
    habitats: ['The Dark Abyss'],
    afflictions: [],
    baseHp: 52,
    baseAttack: 16,
    staggerThreshold: calculateStaggerThreshold('skel_archer', 1),
    drops: ['Bone Fragment', 'Ancient Gear'],
    tactics: 'Draws bone arrows during a 0.75s white particle telegraph (2.6s cooldown). Use walls as cover or dissolve incoming arrows with Acid Spit [Q].',
    description: 'Hollow-eyed marksman firing sharpened femurs down narrow labyrinth corridors with deadly velocity.',
    accentColor: '#f5ebd7',
  },
  {
    id: 'skel_mage',
    name: 'Bone Lich',
    title: 'Ashen Arcanist',
    category: 'skeletons',
    dangerRating: 4,
    combatRole: 'Spellcaster',
    habitats: ['Fungal Bloom'],
    afflictions: ['burn'],
    baseHp: 52,
    baseAttack: 16,
    staggerThreshold: calculateStaggerThreshold('skel_mage', 1),
    drops: ['Bone Fragment', 'Tomb Iron'],
    tactics: 'Fires violet bolts that inflict Burn (rapid thermal damage over 3s). Counter-fire Acid Spit [Q] when purple sparks gather around its staff.',
    description: 'Remains of a forbidden necromancer clad in tattered violet vestments, still channeling searing corpse-fire.',
    accentColor: '#c084fc',
  },
  {
    id: 'skel_juggernaut',
    name: 'Tomb Juggernaut',
    title: 'Ironclad Bulwark',
    category: 'skeletons',
    dangerRating: 4,
    combatRole: 'Melee',
    habitats: ['Ossuary Labyrinth', 'The Sunken Crypts'],
    afflictions: [],
    baseHp: 75,
    baseAttack: 12,
    staggerThreshold: calculateStaggerThreshold('skel_juggernaut', 1),
    drops: ['Bone Fragment', 'Tomb Iron', 'Ancient Gear'],
    tactics: 'High HP and heavy posture gauge. Use Bone Mech Hydraulic Slam (+45 stagger) or sustained Acid Spit to shatter its stance.',
    description: 'Broad-shouldered vault enforcer riveted with tomb iron plates. Drops prime mechanical salvage when devoured.',
    accentColor: '#f59e0b',
  },

  // 4. Chamber Sovereigns (Bosses)
  {
    id: 'boss_goliath',
    name: 'The Ossuary Goliath',
    title: 'Sovereign of Piled Bone',
    category: 'bosses',
    dangerRating: 5,
    combatRole: 'Sovereign',
    habitats: ['Sanctum of the Beast (Chamber 20+)'],
    afflictions: [],
    baseHp: 335,
    baseAttack: 24,
    staggerThreshold: calculateStaggerThreshold('boss_goliath', 5),
    drops: ['Bone Fragment x6', 'Ancient Gear x3', 'Tomb Iron x2', 'Soul Ichor x5'],
    tactics: 'Massive posture bar and crushing mace sweeps. Kite around sanctum pillars and craft the Ossature Exosuit before engaging.',
    description: 'A towering amalgamation fused from a hundred fallen knights, bound by glowing green sinew and clockwork joints.',
    accentColor: '#34d399',
  },
  {
    id: 'boss_dreadbat',
    name: 'Vesper the Flayed Monarch',
    title: 'Winged Terror of the Vault',
    category: 'bosses',
    dangerRating: 5,
    combatRole: 'Sovereign',
    habitats: ['Sanctum of the Beast (Chamber 5)'],
    afflictions: ['paralysis'],
    baseHp: 430,
    baseAttack: 22,
    staggerThreshold: calculateStaggerThreshold('boss_dreadbat', 5),
    drops: ['Bone Fragment x6', 'Ancient Gear x3', 'Tomb Iron x2', 'Soul Ichor x5'],
    tactics: 'Airborne predator emitting crimson Sonic Screeches that inflict Paralysis. Intercept screeches with Acid Spit and punish during stagger.',
    description: 'A colossal cavern chiropteran whose stretched crimson membranes rattle the dust from ancient catacomb rafters.',
    accentColor: '#f43f5e',
  },
  {
    id: 'boss_olm',
    name: 'The Abyssal Olm',
    title: 'Blind Sovereign of Floods',
    category: 'bosses',
    dangerRating: 5,
    combatRole: 'Sovereign',
    habitats: ['Sanctum of the Beast (Chamber 10)'],
    afflictions: ['sleep'],
    baseHp: 495,
    baseAttack: 25,
    staggerThreshold: calculateStaggerThreshold('boss_olm', 10),
    drops: ['Bone Fragment x6', 'Ancient Gear x3', 'Tomb Iron x2', 'Soul Ichor x5'],
    tactics: 'Periodically submerges beneath subterranean currents and surfaces to fire Sleep-inducing Water Torrents. Keep moving when it emerges.',
    description: 'An ancient blind cave amphibian bloated on drowned souls. Senses prey through ripples in the stone.',
    accentColor: '#06b6d4',
  },
  {
    id: 'boss_velvet_worm',
    name: 'Peripatus the Ancient',
    title: 'Fourteen-Ringed Constrictor',
    category: 'bosses',
    dangerRating: 5,
    combatRole: 'Sovereign',
    habitats: ['Sanctum of the Beast (Chamber 15)'],
    afflictions: [],
    baseHp: 560,
    baseAttack: 26,
    staggerThreshold: calculateStaggerThreshold('boss_velvet_worm', 15),
    drops: ['Bone Fragment x6', 'Ancient Gear x3', 'Tomb Iron x2', 'Soul Ichor x5'],
    tactics: 'Sweeps across the arena with fourteen undulating ivory segments. Maintain distance during its windup and unleash Bone Missiles.',
    description: 'A primordial subterranean leviathan related distantly to surface velvet worms, grown gargantuan in the forgotten dark.',
    accentColor: '#e2e8f0',
  },
];

export const INITIAL_ENCOUNTERED_ENEMIES: EnemyType[] = [
  'skel_swordsman',
  'spider_grave',
];

export function getBestiaryEntry(id: EnemyType): BestiaryEntry | undefined {
  return BESTIARY_ENTRIES.find((entry) => entry.id === id);
}

export function recordEnemyEncounter(
  encountered: EnemyType[],
  enemyType: EnemyType
): { updated: EnemyType[]; isNew: boolean } {
  if (encountered.includes(enemyType)) {
    return { updated: encountered, isNew: false };
  }
  return { updated: [...encountered, enemyType], isNew: true };
}

export function incrementEnemyKill(
  kills: Record<string, number>,
  enemyType: EnemyType
): Record<string, number> {
  return {
    ...kills,
    [enemyType]: (kills[enemyType] || 0) + 1,
  };
}

export function filterBestiaryEntries(
  entries: BestiaryEntry[],
  category: BestiaryCategory | 'all',
  searchQuery: string = ''
): BestiaryEntry[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return entries.filter((entry) => {
    const matchesCategory = category === 'all' || entry.category === category;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      entry.name.toLowerCase().includes(normalizedQuery) ||
      entry.title.toLowerCase().includes(normalizedQuery) ||
      entry.habitats.some((h) => h.toLowerCase().includes(normalizedQuery)) ||
      entry.afflictions.some((a) => a.toLowerCase().includes(normalizedQuery))
    );
  });
}

export function getBestiaryProgress(encountered: EnemyType[]): {
  discovered: number;
  total: number;
  percentage: number;
} {
  const uniqueValid = new Set(
    encountered.filter((id) => BESTIARY_ENTRIES.some((entry) => entry.id === id))
  );
  const discovered = uniqueValid.size;
  const total = BESTIARY_ENTRIES.length;
  const percentage = total > 0 ? Math.round((discovered / total) * 100) : 0;
  return { discovered, total, percentage };
}
