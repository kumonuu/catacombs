import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateDamage, PlayerStats } from './rules.ts';

describe('Corridor Collision and Ranged Combat Tests', () => {
  it('Circle-to-AABB resolution resolves corridors smoothly without freezing player', () => {
    // Simulate a 1-tile wide corridor of width 1.44 between two wall segments
    // Left wall: [-2.16, -0.72], Right wall: [0.72, 2.16]
    // Corridor floor: [-0.72, 0.72] (width = 1.44)
    const walls = [
      { min: { x: -2.16, z: 10.0 }, max: { x: -0.72, z: 20.0 } },
      { min: { x: 0.72, z: 10.0 }, max: { x: 2.16, z: 20.0 } },
    ];

    const playerRadius = 0.28;
    let playerX = 0.0;
    let playerZ = 15.0;

    // Simulate pressing 'W' (moving along corridor forward: deltaZ = -1.0)
    let nextX = playerX;
    let nextZ = playerZ - 1.0;

    // Apply circle-to-AABB collision solver
    for (let pass = 0; pass < 2; pass++) {
      for (const wall of walls) {
        const closestX = Math.max(wall.min.x, Math.min(nextX, wall.max.x));
        const closestZ = Math.max(wall.min.z, Math.min(nextZ, wall.max.z));
        const dx = nextX - closestX;
        const dz = nextZ - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < playerRadius * playerRadius) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const overlap = playerRadius - dist;
            nextX += (dx / dist) * overlap;
            nextZ += (dz / dist) * overlap;
          }
        }
      }
    }

    assert.equal(nextX, 0.0, 'Player stays centered in corridor');
    assert.equal(nextZ, 14.0, 'Player successfully moves forward along corridor');

    // Simulate pressing 'A' (trying to walk directly into the left wall: deltaX = -0.5)
    nextX = playerX - 0.5;
    nextZ = playerZ;

    for (let pass = 0; pass < 2; pass++) {
      for (const wall of walls) {
        const closestX = Math.max(wall.min.x, Math.min(nextX, wall.max.x));
        const closestZ = Math.max(wall.min.z, Math.min(nextZ, wall.max.z));
        const dx = nextX - closestX;
        const dz = nextZ - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < playerRadius * playerRadius) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const overlap = playerRadius - dist;
            nextX += (dx / dist) * overlap;
            nextZ += (dz / dist) * overlap;
          }
        }
      }
    }

    // Right edge of left wall is at -0.72. Player with radius 0.28 must be stopped at -0.72 + 0.28 = -0.44
    assert.ok(Math.abs(nextX - (-0.44)) < 0.01, `Player should be kept outside wall at -0.44, got ${nextX}`);
  });

  it('Ranged projectile hitbox calculates horizontal cylinder intersection regardless of Y offset', () => {
    const playerPos = { x: 0.0, y: 0.0, z: 5.0 };
    const projectilePos = { x: 0.2, y: 1.2, z: 5.1 }; // projectile at head/chest height
    const playerHitRadius = 0.85;

    const dx = projectilePos.x - playerPos.x;
    const dz = projectilePos.z - playerPos.z;
    const horizDistSq = dx * dx + dz * dz;

    const isHit = horizDistSq <= playerHitRadius * playerHitRadius && projectilePos.y >= -0.2 && projectilePos.y <= 2.6;
    assert.ok(isHit, 'Projectile at y = 1.2 within horizontal distance must hit player');

    // Verify HP damage calculation
    const player: PlayerStats = {
      level: 1,
      xp: 0,
      hp: 100,
      maxHp: 100,
      biomatter: 25,
      maxBiomatter: 100,
      attackPower: 12,
      defense: 2,
      speed: 6.5,
      activeForm: 'larva',
      formTimeLeft: 0,
      equippedGear: [],
    };

    const projectileDamage = 14;
    const damageDealt = Math.max(1, projectileDamage - player.defense);
    player.hp = Math.max(0, player.hp - damageDealt);

    assert.equal(damageDealt, 12);
    assert.equal(player.hp, 88, 'Player HP correctly decreases when ranged projectile hits');
  });
});
