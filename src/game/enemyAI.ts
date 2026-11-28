/**
 * Tactical Enemy AI Module for Catacombs:
 * - Lightweight Finite State Machine (patrol -> chase -> search -> patrol, staggered, dead)
 * - Bresenham Grid Line-of-Sight (LOS) & Sensory Aggro Triggers
 * - Grid A* Pathfinding with Dynamic Crowd-Occupancy Cost Penalties (anti-bottleneck)
 * - 8-Direction Context Steering (interest vs. danger vectors) for flanking & surrounding
 * - Goal-Oriented Action Planning (GOAP) adapting to Player Playstyle & Power Level
 *
 * Pure TypeScript decoupled from Three.js and DOM for deterministic unit testing.
 */

import { TILE_FLOOR, TILE_WALL, TILE_WATER } from './mazeGen.ts';
import { AABB2D, EnemyType, PlaystyleArchetype } from './rules.ts';

export type EnemyFSMState = 'patrol' | 'chase' | 'search' | 'staggered' | 'dead';

export type GoapActionId =
  | 'patrol'
  | 'investigate_last_known'
  | 'flank_surround'
  | 'kite_retreat'
  | 'melee_strike'
  | 'telegraphed_lunge'
  | 'ranged_snipe'
  | 'elite_volley'
  | 'deploy_hazard';

export interface GridCoord {
  gx: number;
  gy: number;
}

export interface GoapContext {
  enemyType: EnemyType;
  fsmState: EnemyFSMState;
  isRanged: boolean;
  isElite: boolean;
  isBoss: boolean;
  distToPlayer: number;
  attackRange: number;
  hasLineOfSight: boolean;
  attackCooldownReady: boolean;
  lungeCooldownReady: boolean;
  hazardCooldownReady: boolean;
  hpRatio: number;
  playstyle: PlaystyleArchetype;
  playerPower: number;
}

export interface GoapPlanResult {
  action: GoapActionId;
  cost: number;
  reason: string;
}

export interface FsmInput {
  currentState: EnemyFSMState;
  distToPlayer: number;
  hasLineOfSight: boolean;
  visionRange: number;
  playerMadeNoise: boolean; // attack or dash recently
  hearingRange: number;
  allyAlerted: boolean;
  tookDamageRecently: boolean;
  searchTimer: number;
  dt: number;
  playerX: number;
  playerZ: number;
  lastKnownX: number;
  lastKnownZ: number;
  enemyX: number;
  enemyZ: number;
}

export interface FsmOutput {
  nextState: EnemyFSMState;
  searchTimer: number;
  lastKnownX: number;
  lastKnownZ: number;
  alertedAllies: boolean;
}

export function isNavigableTile(tile: number | undefined): boolean {
  return tile === TILE_FLOOR || tile === TILE_WATER;
}

/**
 * Bresenham Grid Line-of-Sight check between two maze cells.
 * Returns false if any TILE_WALL lies strictly between start and target.
 */
export function hasGridLineOfSight(
  tiles: number[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const height = tiles.length;
  const width = height > 0 ? tiles[0].length : 0;
  if (width === 0 || height === 0) return true;

  let cx = Math.max(0, Math.min(width - 1, Math.round(x0)));
  let cy = Math.max(0, Math.min(height - 1, Math.round(y0)));
  const tx = Math.max(0, Math.min(width - 1, Math.round(x1)));
  const ty = Math.max(0, Math.min(height - 1, Math.round(y1)));

  const dx = Math.abs(tx - cx);
  const dy = Math.abs(ty - cy);
  const sx = cx < tx ? 1 : -1;
  const sy = cy < ty ? 1 : -1;
  let err = dx - dy;

  while (cx !== tx || cy !== ty) {
    if ((cx !== x0 || cy !== y0) && tiles[cy]?.[cx] === TILE_WALL) {
      return false;
    }
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }

  return tiles[ty]?.[tx] !== TILE_WALL;
}

/**
 * Finds the nearest navigable tile to (gx, gy) if an entity spawns or lands on a wall edge.
 */
export function findNearestNavigableTile(
  tiles: number[][],
  gx: number,
  gy: number
): GridCoord {
  const height = tiles.length;
  const width = height > 0 ? tiles[0].length : 0;
  const clampX = Math.max(1, Math.min(width - 2, Math.round(gx)));
  const clampY = Math.max(1, Math.min(height - 2, Math.round(gy)));

  if (isNavigableTile(tiles[clampY]?.[clampX])) {
    return { gx: clampX, gy: clampY };
  }

  for (let radius = 1; radius <= 6; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = clampX + dx;
        const ny = clampY + dy;
        if (nx > 0 && nx < width - 1 && ny > 0 && ny < height - 1) {
          if (isNavigableTile(tiles[ny]?.[nx])) {
            return { gx: nx, gy: ny };
          }
        }
      }
    }
  }

  return { gx: clampX, gy: clampY };
}

/**
 * Lightweight Enemy FSM: Patrol -> Chase -> Search Last Known Position -> Patrol.
 * Prevents enemies from omnisciently tracking the player across the whole labyrinth
 * without LOS, sound, damage, or ally alert triggers.
 */
export function updateEnemyFSM(input: FsmInput): FsmOutput {
  if (input.currentState === 'dead' || input.currentState === 'staggered') {
    return {
      nextState: input.currentState,
      searchTimer: input.searchTimer,
      lastKnownX: input.lastKnownX,
      lastKnownZ: input.lastKnownZ,
      alertedAllies: false,
    };
  }

  const canSeePlayer = input.hasLineOfSight && input.distToPlayer <= input.visionRange;
  const heardPlayer = input.playerMadeNoise && input.distToPlayer <= input.hearingRange;
  const detected = canSeePlayer || heardPlayer || input.tookDamageRecently || input.allyAlerted;

  if (detected) {
    return {
      nextState: 'chase',
      searchTimer: 4.5,
      lastKnownX: input.playerX,
      lastKnownZ: input.playerZ,
      alertedAllies: input.currentState !== 'chase' || canSeePlayer,
    };
  }

  if (input.currentState === 'chase') {
    return {
      nextState: 'search',
      searchTimer: 4.5,
      lastKnownX: input.lastKnownX,
      lastKnownZ: input.lastKnownZ,
      alertedAllies: false,
    };
  }

  if (input.currentState === 'search') {
    const nextTimer = input.searchTimer - input.dt;
    const distToLastKnown = Math.hypot(
      input.lastKnownX - input.enemyX,
      input.lastKnownZ - input.enemyZ
    );
    if (nextTimer <= 0 || (distToLastKnown < 0.8 && nextTimer < 2.2)) {
      return {
        nextState: 'patrol',
        searchTimer: 0,
        lastKnownX: input.lastKnownX,
        lastKnownZ: input.lastKnownZ,
        alertedAllies: false,
      };
    }
    return {
      nextState: 'search',
      searchTimer: nextTimer,
      lastKnownX: input.lastKnownX,
      lastKnownZ: input.lastKnownZ,
      alertedAllies: false,
    };
  }

  return {
    nextState: 'patrol',
    searchTimer: 0,
    lastKnownX: input.lastKnownX,
    lastKnownZ: input.lastKnownZ,
    alertedAllies: false,
  };
}

/**
 * Grid A* Pathfinding with Dynamic Crowd-Occupancy Penalties.
 * Tiles occupied by sibling enemies receive an additional movement cost so
 * enemies naturally pick alternate hallways and flank instead of bottlenecking
 * in a single-file line.
 */
export function findPathWithCrowdPenalty(
  tiles: number[][],
  start: GridCoord,
  goal: GridCoord,
  occupiedCounts?: number[][],
  crowdPenaltyWeight: number = 4.5
): GridCoord[] {
  const height = tiles.length;
  const width = height > 0 ? tiles[0].length : 0;
  if (width === 0 || height === 0) return [];

  const s = findNearestNavigableTile(tiles, start.gx, start.gy);
  const g = findNearestNavigableTile(tiles, goal.gx, goal.gy);
  if (s.gx === g.gx && s.gy === g.gy) return [g];

  const totalNodes = width * height;
  const gScore = new Float32Array(totalNodes).fill(Infinity);
  const fScore = new Float32Array(totalNodes).fill(Infinity);
  const cameFrom = new Int32Array(totalNodes).fill(-1);
  const closed = new Uint8Array(totalNodes);

  const idx = (x: number, y: number) => y * width + x;
  const startIdx = idx(s.gx, s.gy);
  const goalIdx = idx(g.gx, g.gy);

  const heuristic = (x: number, y: number) => Math.abs(x - g.gx) + Math.abs(y - g.gy);

  gScore[startIdx] = 0;
  fScore[startIdx] = heuristic(s.gx, s.gy);

  const openSet: number[] = [startIdx];
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  let iterations = 0;
  const maxIterations = totalNodes * 2;

  while (openSet.length > 0 && iterations < maxIterations) {
    iterations++;

    // Find lowest fScore in openSet
    let bestPos = 0;
    let bestF = fScore[openSet[0]];
    for (let i = 1; i < openSet.length; i++) {
      const candidateF = fScore[openSet[i]];
      if (candidateF < bestF) {
        bestF = candidateF;
        bestPos = i;
      }
    }

    const current = openSet[bestPos];
    if (current === goalIdx) {
      // Reconstruct path excluding start tile
      const path: GridCoord[] = [];
      let cur = current;
      while (cur !== -1 && cur !== startIdx) {
        path.push({ gx: cur % width, gy: Math.floor(cur / width) });
        cur = cameFrom[cur];
      }
      path.reverse();
      return path;
    }

    openSet.splice(bestPos, 1);
    closed[current] = 1;

    const cx = current % width;
    const cy = Math.floor(current / width);

    for (const dir of dirs) {
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      if (nx <= 0 || nx >= width - 1 || ny <= 0 || ny >= height - 1) continue;
      if (!isNavigableTile(tiles[ny]?.[nx])) continue;

      const nIdx = idx(nx, ny);
      if (closed[nIdx]) continue;

      const crowdCount = occupiedCounts?.[ny]?.[nx] ?? 0;
      const isGoal = nx === g.gx && ny === g.gy;
      const crowdPenalty = isGoal ? 0 : crowdCount * crowdPenaltyWeight;

      // Slight preference against wall-hugging if wide corridors exist
      let adjacentWalls = 0;
      if (tiles[ny - 1]?.[nx] === TILE_WALL) adjacentWalls++;
      if (tiles[ny + 1]?.[nx] === TILE_WALL) adjacentWalls++;
      if (tiles[ny]?.[nx - 1] === TILE_WALL) adjacentWalls++;
      if (tiles[ny]?.[nx + 1] === TILE_WALL) adjacentWalls++;
      const narrowCorridorSurcharge = adjacentWalls >= 2 ? 0.25 : 0;

      const tentativeG = gScore[current] + 1 + crowdPenalty + narrowCorridorSurcharge;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + heuristic(nx, ny);
        if (!openSet.includes(nIdx)) {
          openSet.push(nIdx);
        }
      }
    }
  }

  return [];
}

/**
 * Builds an occupancy matrix counting how many enemies currently occupy each tile.
 */
export function buildOccupancyGrid(
  width: number,
  height: number,
  positions: GridCoord[]
): number[][] {
  const counts = Array.from({ length: height }, () => Array<number>(width).fill(0));
  for (const pos of positions) {
    if (pos.gy >= 0 && pos.gy < height && pos.gx >= 0 && pos.gx < width) {
      counts[pos.gy][pos.gx] += 1;
    }
  }
  return counts;
}

const STEER_DIRS: { dx: number; dz: number }[] = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  return { dx: Math.cos(angle), dz: Math.sin(angle) };
});

/**
 * 8-Direction Context Steering (Interest vs. Danger Vectors).
 * Blends the A* waypoint direction with a lateral flanking offset and avoids
 * nearby allies and wall faces so enemies spread out and surround the player.
 */
export function computeContextSteering(
  posX: number,
  posZ: number,
  targetX: number,
  targetZ: number,
  walls: AABB2D[],
  siblingPositions: { x: number; z: number }[],
  flankAngleOffset: number = 0,
  entityRadius: number = 0.45,
  separationRadius: number = 2.4
): { x: number; z: number } {
  const toTargetX = targetX - posX;
  const toTargetZ = targetZ - posZ;
  const targetDist = Math.hypot(toTargetX, toTargetZ);

  if (targetDist < 0.001) {
    return { x: 0, z: 0 };
  }

  const baseDirX = toTargetX / targetDist;
  const baseDirZ = toTargetZ / targetDist;

  // Apply lateral flanking angle when closing in on player (within ~8 units)
  const flankStrength = targetDist > 1.8 && targetDist < 8.5 ? 1.0 : 0.25;
  const effAngle = flankAngleOffset * flankStrength;
  const cosA = Math.cos(effAngle);
  const sinA = Math.sin(effAngle);
  const desiredX = baseDirX * cosA - baseDirZ * sinA;
  const desiredZ = baseDirX * sinA + baseDirZ * cosA;

  let accumX = 0;
  let accumZ = 0;
  const feelerDist = entityRadius + 0.72;

  for (let i = 0; i < STEER_DIRS.length; i++) {
    const dir = STEER_DIRS[i];
    const dotGoal = dir.dx * desiredX + dir.dz * desiredZ;
    const interest = Math.max(0, dotGoal);

    let danger = 0;

    // 1. Wall proximity danger along this feeler
    const probeX = posX + dir.dx * feelerDist;
    const probeZ = posZ + dir.dz * feelerDist;
    for (const wall of walls) {
      const closestX = Math.max(wall.minX, Math.min(probeX, wall.maxX));
      const closestZ = Math.max(wall.minZ, Math.min(probeZ, wall.maxZ));
      const wdx = probeX - closestX;
      const wdz = probeZ - closestZ;
      const distSq = wdx * wdx + wdz * wdz;
      if (distSq < entityRadius * entityRadius) {
        danger = Math.max(danger, 1.0);
      } else if (distSq < (entityRadius + 0.45) * (entityRadius + 0.45)) {
        danger = Math.max(danger, 0.55);
      }
    }

    // 2. Sibling enemy separation danger (spread out instead of single-file stacking)
    for (const sib of siblingPositions) {
      const sdx = sib.x - posX;
      const sdz = sib.z - posZ;
      const sDist = Math.hypot(sdx, sdz);
      if (sDist > 0.001 && sDist < separationRadius) {
        const sibDirX = sdx / sDist;
        const sibDirZ = sdz / sDist;
        const alignTowardAlly = dir.dx * sibDirX + dir.dz * sibDirZ;
        if (alignTowardAlly > 0.15) {
          const proximity = 1 - sDist / separationRadius;
          danger = Math.max(danger, alignTowardAlly * proximity * 1.15);
        }
      }
    }

    const score = Math.max(0, interest - danger);
    accumX += dir.dx * score;
    accumZ += dir.dz * score;
  }

  const len = Math.hypot(accumX, accumZ);
  if (len < 0.05) {
    // Fallback toward base direction if all rays neutralized
    return { x: baseDirX, z: baseDirZ };
  }
  return { x: accumX / len, z: accumZ / len };
}

/**
 * Goal-Oriented Action Planning (GOAP) Selector:
 * Evaluates preconditions and playstyle-adjusted action costs so enemies
 * adapt tactically to the player (e.g. lunging at kiters, kiting melee brawlers,
 * flanking Bone Mech juggernauts, or spinning mid-combat traps).
 */
export function planEnemyGoapAction(ctx: GoapContext): GoapPlanResult {
  if (ctx.fsmState === 'patrol') {
    return { action: 'patrol', cost: 0.5, reason: 'No target detected; patrolling sector' };
  }
  if (ctx.fsmState === 'search') {
    return { action: 'investigate_last_known', cost: 0.8, reason: 'Lost sight; checking last known coordinates' };
  }

  const candidates: GoapPlanResult[] = [];

  // Default pursuit / flanking always available
  let flankCost = 3.2;
  if (ctx.playstyle === 'ranged_kiter') flankCost -= 0.4;
  candidates.push({ action: 'flank_surround', cost: flankCost, reason: 'Close distance and flank player' });

  // Ranged enemies: Snipe, Elite Volley, and Kite Retreat
  if (ctx.isRanged) {
    if (ctx.distToPlayer < 4.2 && (!ctx.attackCooldownReady || ctx.playstyle === 'melee_brawler' || ctx.playstyle === 'mech_juggernaut')) {
      let kiteCost = 1.6;
      if (ctx.playstyle === 'melee_brawler' || ctx.playstyle === 'mech_juggernaut') kiteCost -= 0.7;
      candidates.push({ action: 'kite_retreat', cost: kiteCost, reason: 'Backpedal to deny melee/mech rush' });
    }

    if (ctx.hasLineOfSight && ctx.distToPlayer <= ctx.attackRange + 1.5 && ctx.attackCooldownReady) {
      if (ctx.isElite) {
        candidates.push({
          action: 'elite_volley',
          cost: 0.85,
          reason: 'Elite spread volley pressures dodging targets',
        });
      } else {
        let snipeCost = 1.1;
        if (ctx.playstyle === 'melee_brawler') snipeCost -= 0.25;
        candidates.push({ action: 'ranged_snipe', cost: snipeCost, reason: 'Clear line-of-sight shot' });
      }
    }
  } else {
    // Melee enemies: Melee Strike and Telegraphed Lunge
    if (ctx.distToPlayer <= ctx.attackRange && ctx.attackCooldownReady) {
      candidates.push({ action: 'melee_strike', cost: 0.9, reason: 'Target within melee reach' });
    }

    const canLunge = ctx.isElite || ctx.isBoss || ctx.playerPower >= 3.0 || ctx.playstyle === 'ranged_kiter' || ctx.playstyle === 'dash_skirmisher';
    if (
      canLunge &&
      ctx.hasLineOfSight &&
      ctx.lungeCooldownReady &&
      ctx.distToPlayer >= 2.8 &&
      ctx.distToPlayer <= 6.5
    ) {
      let lungeCost = 1.55;
      if (ctx.playstyle === 'ranged_kiter') lungeCost = 0.95; // gap-close ranged kiters!
      else if (ctx.playstyle === 'dash_skirmisher') lungeCost = 1.15;
      else if (ctx.isElite) lungeCost = 1.1;
      candidates.push({ action: 'telegraphed_lunge', cost: lungeCost, reason: 'Gap-close lunge strike' });
    }
  }

  // Tactical Hazard Deployment (Weaver Spiders, Elites, and anti-skirmisher control)
  const hazardCapable = ctx.enemyType === 'spider_weaver' || ctx.isElite || ctx.enemyType === 'skel_mage';
  if (hazardCapable && ctx.hazardCooldownReady && ctx.hasLineOfSight && ctx.distToPlayer >= 2.2 && ctx.distToPlayer <= 8.0) {
    let hazardCost = 2.1;
    if (ctx.playstyle === 'dash_skirmisher') hazardCost = 0.85; // snare speedy dashers!
    else if (ctx.playstyle === 'melee_brawler' || ctx.playstyle === 'mech_juggernaut') hazardCost = 1.05;
    candidates.push({ action: 'deploy_hazard', cost: hazardCost, reason: 'Deploy snare/hazard to control arena' });
  }

  candidates.sort((a, b) => a.cost - b.cost);
  return candidates[0];
}

/**
 * Reactive Encounter Roster Builder:
 * Adapts the chamber's enemy roster to player power and dominant playstyle
 * so strong builds or Bone Mech crutches trigger counter-archetypes.
 */
export function selectReactiveEnemyType(
  basePool: EnemyType[],
  index: number,
  playstyle: PlaystyleArchetype,
  playerPower: number,
  chamberType: string
): EnemyType {
  // Always preserve iconic Dark Abyss glowworms so dark rooms remain navigable
  if (chamberType === 'dark_abyss' && index < 2) {
    return 'glowworm';
  }

  // When player relies on a specific dominant style or high power, inject counter-threats
  if (index % 3 === 1 && playerPower >= 2.6) {
    if (playstyle === 'melee_brawler' || playstyle === 'mech_juggernaut') {
      return chamberType === 'dark_abyss' ? 'soul_frenzied' : 'skel_mage';
    }
    if (playstyle === 'ranged_kiter') {
      return chamberType === 'flooded_grotto' ? 'scorpion' : 'spider_grave';
    }
    if (playstyle === 'dash_skirmisher') {
      return 'spider_weaver';
    }
  }

  if (index % 4 === 3 && playerPower >= 4.0) {
    return 'skel_juggernaut';
  }

  return basePool[index % basePool.length];
}
