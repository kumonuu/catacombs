import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BESTIARY_ENTRIES,
  getBestiaryEntry,
  recordEnemyEncounter,
  incrementEnemyKill,
  filterBestiaryEntries,
  getBestiaryProgress,
} from './bestiary';
import { EnemyType } from './rules';

test('Bestiary documents all 16 enemy types with complete metadata', () => {
  const allTypes: EnemyType[] = [
    'soul_vengeful',
    'soul_sorrowful',
    'soul_frenzied',
    'soul_serene',
    'spider_grave',
    'spider_weaver',
    'scorpion',
    'glowworm',
    'skel_swordsman',
    'skel_archer',
    'skel_mage',
    'skel_juggernaut',
    'boss_goliath',
    'boss_dreadbat',
    'boss_olm',
    'boss_velvet_worm',
  ];

  assert.equal(BESTIARY_ENTRIES.length, allTypes.length);
  for (const type of allTypes) {
    const entry = getBestiaryEntry(type);
    assert.ok(entry, `Missing bestiary entry for ${type}`);
    assert.ok(entry.name.length > 0);
    assert.ok(entry.description.length > 10);
    assert.ok(entry.tactics.length > 10);
    assert.ok(entry.habitats.length > 0);
  }
});

test('recordEnemyEncounter unlocks new species without duplicating existing entries', () => {
  const first = recordEnemyEncounter(['skel_swordsman'], 'glowworm');
  assert.equal(first.isNew, true);
  assert.deepEqual(first.updated, ['skel_swordsman', 'glowworm']);

  const duplicate = recordEnemyEncounter(first.updated, 'glowworm');
  assert.equal(duplicate.isNew, false);
  assert.deepEqual(duplicate.updated, ['skel_swordsman', 'glowworm']);
});

test('incrementEnemyKill tallies slain/devoured counts per enemy type', () => {
  let kills = incrementEnemyKill({}, 'scorpion');
  kills = incrementEnemyKill(kills, 'scorpion');
  kills = incrementEnemyKill(kills, 'boss_dreadbat');

  assert.equal(kills['scorpion'], 2);
  assert.equal(kills['boss_dreadbat'], 1);
});

test('filterBestiaryEntries filters accurately by category and search query', () => {
  const bosses = filterBestiaryEntries(BESTIARY_ENTRIES, 'bosses');
  assert.equal(bosses.length, 4);

  const poisonEnemies = filterBestiaryEntries(BESTIARY_ENTRIES, 'all', 'poison');
  assert.ok(poisonEnemies.some((e) => e.id === 'scorpion'));
  assert.ok(poisonEnemies.some((e) => e.id === 'spider_weaver'));

  const grottoBoss = filterBestiaryEntries(BESTIARY_ENTRIES, 'arachnids', 'grotto');
  assert.ok(grottoBoss.length >= 2);
});

test('getBestiaryProgress calculates discovered count and completion percentage', () => {
  const prog = getBestiaryProgress(['skel_swordsman', 'spider_grave', 'boss_olm', 'boss_olm']);
  assert.equal(prog.discovered, 3);
  assert.equal(prog.total, 16);
  assert.equal(prog.percentage, 19);
});
