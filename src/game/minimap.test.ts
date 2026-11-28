import test from 'node:test';
import assert from 'node:assert/strict';
import {
  worldToMazeGrid,
  createExploredGrid,
  revealFogOfWar,
  getVisionRadiusTiles,
  getChamberExplorationPercent,
  recordChamberSnapshot,
  ExploredChamberSnapshot,
} from './minimap';
import { TILE_FLOOR, TILE_WALL } from './mazeGen';

test('worldToMazeGrid maps world center and outer bounds safely', () => {
  const center = worldToMazeGrid(0, 0, 36, 36, 25, 25);
  assert.deepEqual(center, { gx: 12, gy: 12 });

  const clampedMin = worldToMazeGrid(-999, -999, 36, 36, 25, 25);
  assert.deepEqual(clampedMin, { gx: 0, gy: 0 });

  const clampedMax = worldToMazeGrid(999, 999, 36, 36, 25, 25);
  assert.deepEqual(clampedMax, { gx: 24, gy: 24 });
});

test('revealFogOfWar unlocks tiles within vision radius without exceeding grid bounds', () => {
  const explored = createExploredGrid(11, 11);
  const revealed = revealFogOfWar(explored, 5, 5, 2);

  assert.equal(explored[5][5], true);
  assert.equal(explored[5][7], true);
  assert.equal(explored[3][5], true);
  assert.equal(explored[0][0], false);
  assert.equal(revealed, 13);

  // Calling again at same tile yields 0 newly revealed tiles
  const repeat = revealFogOfWar(explored, 5, 5, 2);
  assert.equal(repeat, 0);
});

test('getVisionRadiusTiles scales down in dark_abyss unless bio_bulb is crafted', () => {
  assert.ok(getVisionRadiusTiles('dark_abyss', false) < getVisionRadiusTiles('standard', false));
  assert.ok(getVisionRadiusTiles('dark_abyss', true) > getVisionRadiusTiles('dark_abyss', false));
  assert.ok(getVisionRadiusTiles('boss', false) >= 12);
});

test('getChamberExplorationPercent measures explored navigable tiles accurately', () => {
  const tiles = [
    [TILE_WALL, TILE_WALL, TILE_WALL],
    [TILE_WALL, TILE_FLOOR, TILE_FLOOR],
    [TILE_WALL, TILE_WALL, TILE_WALL],
  ];
  const explored = createExploredGrid(3, 3);
  explored[1][1] = true;

  assert.equal(getChamberExplorationPercent(tiles, explored), 50);
  explored[1][2] = true;
  assert.equal(getChamberExplorationPercent(tiles, explored), 100);
});

test('recordChamberSnapshot appends new chambers and updates existing ones cleanly', () => {
  const base: ExploredChamberSnapshot = {
    chamberNum: 1,
    chamberType: 'ossuary_maze',
    width: 3,
    height: 3,
    tiles: [[TILE_FLOOR]],
    explored: [[true]],
    entrance: { x: 1, y: 2 },
    exit: { x: 1, y: 0 },
    isCleared: false,
    chests: [],
    lorePedestals: [],
  };

  let history = recordChamberSnapshot([], base);
  assert.equal(history.length, 1);

  history = recordChamberSnapshot(history, { ...base, isCleared: true });
  assert.equal(history.length, 1);
  assert.equal(history[0].isCleared, true);

  history = recordChamberSnapshot(history, { ...base, chamberNum: 2, chamberType: 'flooded_grotto' });
  assert.equal(history.length, 2);
});
