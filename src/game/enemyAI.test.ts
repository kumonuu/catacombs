import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOccupancyGrid,
  computeContextSteering,
  findPathWithCrowdPenalty,
  hasGridLineOfSight,
  planEnemyGoapAction,
  selectReactiveEnemyType,
  updateEnemyFSM,
} from './enemyAI.ts';
import { TILE_FLOOR, TILE_WALL } from './mazeGen.ts';
import {
  calculatePlayerPowerLevel,
  classifyPlaystyle,
  computeEliteSpawnCount,
  createInitialPlayer,
  createInitialPlaystyleProfile,
  resolveCircleWallCollision,
} from './rules.ts';

describe('Enemy AI: Line of Sight, FSM, Crowd Pathfinding, Context Steering, GOAP & Collision', () => {
  it('blocks grid line-of-sight when a wall separates enemy and player', () => {
    const tiles = [
      [TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_WALL, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL],
    ];

    // Blocked across center wall (1,2) -> (3,2)
    assert.equal(hasGridLineOfSight(tiles, 1, 2, 3, 2), false);
    // Clear along open corridor (1,1) -> (3,1)
    assert.equal(hasGridLineOfSight(tiles, 1, 1, 3, 1), true);
  });

  it('transitions FSM smoothly: patrol -> chase -> search last known -> patrol', () => {
    // 1. Patrol stays patrol if no LOS, no noise, no damage
    const stayPatrol = updateEnemyFSM({
      currentState: 'patrol',
      distToPlayer: 10,
      hasLineOfSight: false,
      visionRange: 11,
      playerMadeNoise: false,
      hearingRange: 7,
      allyAlerted: false,
      tookDamageRecently: false,
      searchTimer: 0,
      dt: 0.1,
      playerX: 5,
      playerZ: -5,
      lastKnownX: 0,
      lastKnownZ: 0,
      enemyX: 0,
      enemyZ: 0,
    });
    assert.equal(stayPatrol.nextState, 'patrol');

    // 2. Seeing player triggers chase and updates lastKnownPos
    const enterChase = updateEnemyFSM({
      currentState: 'patrol',
      distToPlayer: 8,
      hasLineOfSight: true,
      visionRange: 11,
      playerMadeNoise: false,
      hearingRange: 7,
      allyAlerted: false,
      tookDamageRecently: false,
      searchTimer: 0,
      dt: 0.1,
      playerX: 6,
      playerZ: -4,
      lastKnownX: 0,
      lastKnownZ: 0,
      enemyX: 0,
      enemyZ: 0,
    });
    assert.equal(enterChase.nextState, 'chase');
    assert.equal(enterChase.lastKnownX, 6);
    assert.equal(enterChase.lastKnownZ, -4);

    // 3. Losing LOS drops chase -> search
    const enterSearch = updateEnemyFSM({
      currentState: 'chase',
      distToPlayer: 9,
      hasLineOfSight: false,
      visionRange: 11,
      playerMadeNoise: false,
      hearingRange: 7,
      allyAlerted: false,
      tookDamageRecently: false,
      searchTimer: 4.5,
      dt: 0.1,
      playerX: 12,
      playerZ: -10,
      lastKnownX: 6,
      lastKnownZ: -4,
      enemyX: 1,
      enemyZ: -1,
    });
    assert.equal(enterSearch.nextState, 'search');

    // 4. Exhausting searchTimer reverts search -> patrol
    const backToPatrol = updateEnemyFSM({
      currentState: 'search',
      distToPlayer: 14,
      hasLineOfSight: false,
      visionRange: 11,
      playerMadeNoise: false,
      hearingRange: 7,
      allyAlerted: false,
      tookDamageRecently: false,
      searchTimer: 0.2,
      dt: 0.5,
      playerX: 12,
      playerZ: -10,
      lastKnownX: 6,
      lastKnownZ: -4,
      enemyX: 5.8,
      enemyZ: -4.1,
    });
    assert.equal(backToPatrol.nextState, 'patrol');
  });

  it('reroutes A* path through alternate corridor when primary doorway is congested', () => {
    // 7x7 grid with two vertical routes (x=1 and x=5) separated by wall pillar at (3,3)
    const tiles = [
      [TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_WALL, TILE_FLOOR, TILE_WALL, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_WALL, TILE_FLOOR, TILE_WALL, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_WALL, TILE_FLOOR, TILE_WALL, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL, TILE_WALL],
    ];

    // Shortest path from (3,5) to (3,1) is straight up center x=3
    const emptyCounts = buildOccupancyGrid(7, 7, []);
    const directPath = findPathWithCrowdPenalty(tiles, { gx: 3, gy: 5 }, { gx: 3, gy: 1 }, emptyCounts, 5.0);
    assert.ok(directPath.some((p) => p.gx === 3 && p.gy === 3));

    // Block center corridor with 2 other enemies at (3,4) and (3,3)
    const crowded = buildOccupancyGrid(7, 7, [
      { gx: 3, gy: 4 },
      { gx: 3, gy: 3 },
      { gx: 3, gy: 3 },
    ]);
    const flankPath = findPathWithCrowdPenalty(tiles, { gx: 3, gy: 5 }, { gx: 3, gy: 1 }, crowded, 6.0);
    assert.ok(flankPath.length > 0);
    assert.equal(flankPath.some((p) => p.gx === 1 || p.gx === 5), true);
  });

  it('context steering spreads enemies laterally away from nearby allies', () => {
    const steerLeft = computeContextSteering(
      0,
      5,
      0,
      0,
      [],
      [{ x: 0.4, z: 3.5 }], // ally blocking slightly right-ahead
      -0.5,
      0.45,
      2.6
    );
    const steerRight = computeContextSteering(
      0,
      5,
      0,
      0,
      [],
      [{ x: -0.4, z: 3.5 }], // ally blocking slightly left-ahead
      0.5,
      0.45,
      2.6
    );
    assert.ok(steerLeft.x < 0, `expected leftward flank, got ${steerLeft.x}`);
    assert.ok(steerRight.x > 0, `expected rightward flank, got ${steerRight.x}`);
  });

  it('GOAP adapts action selection to player playstyle and elite status', () => {
    // Against a ranged kiter, elite melee enemy chooses telegraphed_lunge to close the gap
    const antiKiter = planEnemyGoapAction({
      enemyType: 'skel_swordsman',
      fsmState: 'chase',
      isRanged: false,
      isElite: true,
      isBoss: false,
      distToPlayer: 4.5,
      attackRange: 2.2,
      hasLineOfSight: true,
      attackCooldownReady: true,
      lungeCooldownReady: true,
      hazardCooldownReady: false,
      hpRatio: 1,
      playstyle: 'ranged_kiter',
      playerPower: 3.5,
    });
    assert.equal(antiKiter.action, 'telegraphed_lunge');

    // Against a melee brawler up close, ranged enemy chooses kite_retreat when shot is on cooldown
    const antiBrawler = planEnemyGoapAction({
      enemyType: 'skel_archer',
      fsmState: 'chase',
      isRanged: true,
      isElite: false,
      isBoss: false,
      distToPlayer: 2.5,
      attackRange: 8.5,
      hasLineOfSight: true,
      attackCooldownReady: false,
      lungeCooldownReady: false,
      hazardCooldownReady: false,
      hpRatio: 1,
      playstyle: 'melee_brawler',
      playerPower: 3.0,
    });
    assert.equal(antiBrawler.action, 'kite_retreat');

    // Elite ranged enemy prefers 3-shot elite_volley when ready
    const eliteShot = planEnemyGoapAction({
      enemyType: 'skel_mage',
      fsmState: 'chase',
      isRanged: true,
      isElite: true,
      isBoss: false,
      distToPlayer: 7.0,
      attackRange: 8.5,
      hasLineOfSight: true,
      attackCooldownReady: true,
      lungeCooldownReady: false,
      hazardCooldownReady: false,
      hpRatio: 1,
      playstyle: 'balanced',
      playerPower: 4.0,
    });
    assert.equal(eliteShot.action, 'elite_volley');
  });

  it('classifies player playstyle, computes power level, scales elites, and builds reactive rosters', () => {
    const kiterProfile = createInitialPlaystyleProfile();
    kiterProfile.rangedAcidShots = 10;
    kiterProfile.meleeAttacks = 2;
    assert.equal(classifyPlaystyle(kiterProfile), 'ranged_kiter');

    const mechProfile = createInitialPlaystyleProfile();
    mechProfile.mechSeconds = 15;
    assert.equal(classifyPlaystyle(mechProfile), 'mech_juggernaut');

    const p = createInitialPlayer([]);
    p.level = 3;
    p.attackPower = 25;
    p.activeForm = 'bone_mech';
    const power = calculatePlayerPowerLevel(p, 4, ['t1', 't2']);
    assert.ok(power > 5.0);
    assert.equal(computeEliteSpawnCount(4, power), 3);
    assert.equal(computeEliteSpawnCount(5, power), 0); // boss chamber

    // Reactive roster injects mages against mech_juggernaut & preserves glowworms in dark_abyss
    assert.equal(
      selectReactiveEnemyType(['skel_swordsman'], 1, 'mech_juggernaut', 4.0, 'ossuary_maze'),
      'skel_mage'
    );
    assert.equal(
      selectReactiveEnemyType(['skel_archer'], 0, 'ranged_kiter', 4.0, 'dark_abyss'),
      'glowworm'
    );
  });

  it('resolveCircleWallCollision pushes entities cleanly out of walls', () => {
    const walls = [{ minX: -1, maxX: 1, minZ: -1, maxZ: 1 }];
    const pushed = resolveCircleWallCollision(0.85, 0.2, 0.5, walls);
    assert.ok(pushed.x >= 1.49, `expected x pushed outside wall maxX+radius, got ${pushed.x}`);

    // Center deep inside wall pushes out to nearest face
    const inside = resolveCircleWallCollision(0.7, 0.0, 0.5, walls);
    assert.ok(inside.x >= 1.49, `expected inside center pushed to right face, got ${inside.x}`);
  });
});
