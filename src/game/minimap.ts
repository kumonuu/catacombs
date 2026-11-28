/**
 * Pure Mini-Map State, Fog-of-War Exploration, and Chamber History helpers.
 * Decoupled from DOM/Three.js so coordinate math and exploration logic
 * can be verified deterministically with unit tests.
 */

import { ChamberType } from './rules.ts';
import { TILE_FLOOR, TILE_WALL, TILE_WATER } from './mazeGen.ts';

export interface MinimapEnemyMarker {
  gx: number;
  gy: number;
  isBoss: boolean;
  isElite?: boolean;
  isStaggered: boolean;
}

export interface MinimapPointOfInterest {
  gx: number;
  gy: number;
  opened?: boolean;
  discovered?: boolean;
}

export interface MinimapHazardMarker {
  gx: number;
  gy: number;
  type: 'acid_vent' | 'bone_spikes' | 'necrotic_rune';
  isDestroyed?: boolean;
}

export interface ExploredChamberSnapshot {
  chamberNum: number;
  chamberType: ChamberType;
  width: number;
  height: number;
  tiles: number[][];
  explored: boolean[][];
  entrance: { x: number; y: number };
  exit: { x: number; y: number };
  isCleared: boolean;
  chests: MinimapPointOfInterest[];
  lorePedestals: MinimapPointOfInterest[];
  hazards?: MinimapHazardMarker[];
}

export interface MinimapLiveState {
  activeChamber: ExploredChamberSnapshot;
  history: ExploredChamberSnapshot[];
  playerGridX: number;
  playerGridY: number;
  playerFacing: number; // radians, 0 = North (-Z)
  enemies: MinimapEnemyMarker[];
  revealCluesAndExit: boolean; // true when trait_ancestral_echo is unlocked
}

/**
 * Converts Three.js world coordinates (x, z) to discrete 2D maze grid coordinates (gx, gy).
 */
export function worldToMazeGrid(
  worldX: number,
  worldZ: number,
  chamberWidth: number,
  chamberHeight: number,
  gridWidth: number,
  gridHeight: number
): { gx: number; gy: number } {
  const tileW = chamberWidth / gridWidth;
  const tileH = chamberHeight / gridHeight;
  const rawX = Math.round(worldX / tileW + (gridWidth - 1) / 2);
  const rawY = Math.round(worldZ / tileH + (gridHeight - 1) / 2);

  return {
    gx: Math.max(0, Math.min(gridWidth - 1, rawX)),
    gy: Math.max(0, Math.min(gridHeight - 1, rawY)),
  };
}

/**
 * Allocates an unexplored boolean matrix matching the maze grid dimensions.
 */
export function createExploredGrid(width: number, height: number): boolean[][] {
  return Array.from({ length: height }, () => Array<boolean>(width).fill(false));
}

/**
 * Reveals circular fog-of-war tiles around the player's current grid position.
 * Returns count of newly revealed floor/water tiles.
 */
export function revealFogOfWar(
  explored: boolean[][],
  centerX: number,
  centerY: number,
  radius: number
): number {
  const height = explored.length;
  const width = height > 0 ? explored[0].length : 0;
  const rSq = radius * radius;
  let newlyRevealed = 0;

  const minY = Math.max(0, Math.floor(centerY - radius));
  const maxY = Math.min(height - 1, Math.ceil(centerY + radius));
  const minX = Math.max(0, Math.floor(centerX - radius));
  const maxX = Math.min(width - 1, Math.ceil(centerX + radius));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - centerX;
      const dy = y - centerY;
      if (dx * dx + dy * dy <= rSq) {
        if (!explored[y][x]) {
          explored[y][x] = true;
          newlyRevealed++;
        }
      }
    }
  }

  return newlyRevealed;
}

/**
 * Computes vision radius in grid tiles based on chamber theme and equipped passives.
 */
export function getVisionRadiusTiles(
  chamberType: ChamberType,
  hasBioBulb: boolean = false
): number {
  if (chamberType === 'boss') return 14;
  if (chamberType === 'dark_abyss') return hasBioBulb ? 6 : 3.5;
  return hasBioBulb ? 7 : 5;
}

/**
 * Computes percentage of navigable (floor + water) tiles explored inside a chamber.
 */
export function getChamberExplorationPercent(
  tiles: number[][],
  explored: boolean[][]
): number {
  let navigable = 0;
  let seen = 0;
  for (let y = 0; y < tiles.length; y++) {
    for (let x = 0; x < tiles[y].length; x++) {
      if (tiles[y][x] === TILE_FLOOR || tiles[y][x] === TILE_WATER) {
        navigable++;
        if (explored[y]?.[x]) {
          seen++;
        }
      }
    }
  }
  if (navigable === 0) return 100;
  return Math.round((seen / navigable) * 100);
}

/**
 * Inserts or updates a chamber snapshot in the run's explored chamber history.
 */
export function recordChamberSnapshot(
  history: ExploredChamberSnapshot[],
  snapshot: ExploredChamberSnapshot
): ExploredChamberSnapshot[] {
  const existingIdx = history.findIndex((c) => c.chamberNum === snapshot.chamberNum);
  const cloned: ExploredChamberSnapshot = {
    ...snapshot,
    explored: snapshot.explored.map((row) => [...row]),
    chests: snapshot.chests.map((c) => ({ ...c })),
    lorePedestals: snapshot.lorePedestals.map((l) => ({ ...l })),
  };

  if (existingIdx >= 0) {
    const next = [...history];
    next[existingIdx] = cloned;
    return next;
  }
  return [...history, cloned];
}

export { TILE_FLOOR, TILE_WALL, TILE_WATER };
