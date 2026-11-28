import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRAFTING_RECIPES,
  canCraftRecipe,
  craftRecipe,
  devourEnemy,
  calculateDamage,
  checkChamberCleared,
  createInitialPlayer,
  EnemyEntity,
  isPlayerTrappedInWeb,
  damageWebWithAttack,
  generateChestLoot,
  WebEntity,
} from './rules.ts';

test('crafting recipe validation checks available materials correctly', () => {
  const boneMechRecipe = CRAFTING_RECIPES.find(r => r.id === 'recipe_bone_mech')!;
  assert.ok(boneMechRecipe);

  const emptyInventory = {};
  assert.equal(canCraftRecipe(emptyInventory, boneMechRecipe), false);

  const partialInventory = { bone_fragment: 3, ancient_gear: 2, tomb_iron: 1 };
  assert.equal(canCraftRecipe(partialInventory, boneMechRecipe), false);

  const fullInventory = { bone_fragment: 4, ancient_gear: 2, tomb_iron: 1, extra: 5 };
  assert.equal(canCraftRecipe(fullInventory, boneMechRecipe), true);
});

test('craftRecipe consumes exact ingredient counts and removes spent keys', () => {
  const boneMechRecipe = CRAFTING_RECIPES.find(r => r.id === 'recipe_bone_mech')!;
  const inventory = { bone_fragment: 5, ancient_gear: 2, tomb_iron: 1 };

  const result = craftRecipe(inventory, boneMechRecipe);
  assert.equal(result.success, true);
  assert.equal(result.newInventory['bone_fragment'], 1);
  assert.equal(result.newInventory['ancient_gear'], undefined);
  assert.equal(result.newInventory['tomb_iron'], undefined);
});

test('devouring fallen enemy restores player health and biomatter', () => {
  const player = createInitialPlayer();
  player.hp = 40;
  player.biomatter = 10;

  const deadSpider: EnemyEntity = {
    id: 'spider_1',
    type: 'spider_grave',
    name: 'Grave Spider',
    hp: 0,
    maxHp: 30,
    attack: 8,
    defense: 2,
    speed: 4,
    isDead: true,
    isDevoured: false,
    drops: [{ itemId: 'spider_silk', count: 2 }],
    soulValue: 2,
  };

  const outcome = devourEnemy(player, deadSpider, []);
  assert.ok(outcome.updatedPlayer.hp > 40, 'Health must increase after devouring');
  assert.ok(outcome.updatedPlayer.biomatter > 10, 'Biomatter must increase');
  assert.equal(outcome.drops.length, 1);
  assert.equal(outcome.drops[0].itemId, 'spider_silk');
  assert.equal(outcome.soulEssenceGained, 2);
});

test('web trapping detects player within web radius and ignores destroyed webs', () => {
  const webs: WebEntity[] = [
    { id: 'web_1', x: 5, z: 5, radius: 2.0, hp: 30, isDestroyed: false },
    { id: 'web_2', x: -5, z: -5, radius: 2.0, hp: 0, isDestroyed: true },
  ];

  // Inside active web
  assert.equal(isPlayerTrappedInWeb(5.5, 5.2, webs), true);
  // Outside active web
  assert.equal(isPlayerTrappedInWeb(0, 0, webs), false);
  // Inside destroyed web
  assert.equal(isPlayerTrappedInWeb(-5.2, -5.1, webs), false);
});

test('acid spit dissolves spider webs effectively', () => {
  const web: WebEntity = { id: 'web_1', x: 0, z: 0, radius: 2.0, hp: 30, isDestroyed: false };
  const result = damageWebWithAttack(web, 'acid');
  assert.equal(result.destroyed, true);
  assert.equal(web.isDestroyed, true);
});

test('generateChestLoot creates appropriate materials based on chamber', () => {
  const loot = generateChestLoot(3, 'armory');
  assert.ok(loot.length >= 2, 'Chest should contain at least 2 item drops');
  assert.ok(loot.some(item => item.itemId === 'bone_fragment'));
});

test('damage calculation factors in defense and bone mech multiplier', () => {
  const normalDamage = calculateDamage(20, 5, false, false);
  const mechDamage = calculateDamage(20, 5, true, false);

  assert.ok(normalDamage > 0);
  assert.ok(mechDamage > normalDamage * 2, 'Bone mech should deal over 2x damage');
});
