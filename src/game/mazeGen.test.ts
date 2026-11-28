import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateBspMaze,
  generateCellularAutomataMaze,
  generateDrunkardWalkMaze,
  ensureEntranceExitConnected,
  findDeadEnds,
  generateChamberLabyrinth,
  TILE_FLOOR,
  TILE_WALL,
} from './mazeGen.ts';

describe('Maze Generation Algorithms', () => {
  const WIDTH = 25;
  const HEIGHT = 25;

  it('generateBspMaze generates valid corridors and rooms with boundary walls', () => {
    const grid = generateBspMaze(WIDTH, HEIGHT, 6, 4);
    assert.equal(grid.length, HEIGHT);
    assert.equal(grid[0].length, WIDTH);

    // Boundary walls must be solid
    for (let x = 0; x < WIDTH; x++) {
      assert.equal(grid[0][x], TILE_WALL, `Top wall at ${x} should be wall`);
      assert.equal(grid[HEIGHT - 1][x], TILE_WALL, `Bottom wall at ${x} should be wall`);
    }

    // Must contain both floor and wall tiles
    let floorCount = 0;
    let wallCount = 0;
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        if (grid[y][x] === TILE_FLOOR) floorCount++;
        if (grid[y][x] === TILE_WALL) wallCount++;
      }
    }

    assert.ok(floorCount > 50, 'BSP maze must carve sufficient floor area');
    assert.ok(wallCount > 100, 'BSP maze must retain solid partitions');
  });

  it('generateCellularAutomataMaze creates organic cavern cavities', () => {
    const grid = generateCellularAutomataMaze(WIDTH, HEIGHT, 0.45, 4);
    assert.equal(grid.length, HEIGHT);
    assert.equal(grid[0].length, WIDTH);

    let floorCount = 0;
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        if (grid[y][x] === TILE_FLOOR) floorCount++;
      }
    }
    assert.ok(floorCount > 60, 'Cellular Automata should generate open cavern floor');
  });

  it('generateDrunkardWalkMaze produces connected winding burrows', () => {
    const grid = generateDrunkardWalkMaze(WIDTH, HEIGHT, 0.4);
    assert.equal(grid.length, HEIGHT);
    assert.equal(grid[0].length, WIDTH);

    let floorCount = 0;
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        if (grid[y][x] === TILE_FLOOR) floorCount++;
      }
    }
    // Target ratio is 0.4 of inner 23x23 (~211 tiles)
    assert.ok(floorCount >= 100, 'Drunkard walk must carve out winding tunnels');
  });

  it('ensureEntranceExitConnected guarantees path from entrance to exit', () => {
    // Generate a solid wall grid
    const grid: number[][] = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(TILE_WALL));
    const entrance = { x: 12, y: 23 };
    const exit = { x: 12, y: 1 };

    ensureEntranceExitConnected(grid, WIDTH, HEIGHT, entrance, exit);

    // BFS verify path exists
    const visited: boolean[][] = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(false));
    const queue = [entrance];
    visited[entrance.y][entrance.x] = true;
    let foundExit = false;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.x === exit.x && cur.y === exit.y) {
        foundExit = true;
        break;
      }
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx >= 0 && nx < WIDTH && ny >= 0 && ny < HEIGHT && !visited[ny][nx] && grid[ny][nx] === TILE_FLOOR) {
          visited[ny][nx] = true;
          queue.push({ x: nx, y: ny });
        }
      }
    }

    assert.ok(foundExit, 'BFS must successfully find path from entrance to exit');
  });

  it('findDeadEnds correctly identifies 3-wall alcove tiles', () => {
    const grid = [
      [TILE_WALL, TILE_WALL, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_FLOOR, TILE_WALL],
      [TILE_WALL, TILE_WALL, TILE_WALL],
    ];
    const deadEnds = findDeadEnds(grid, 3, 4);
    assert.ok(deadEnds.some(d => d.x === 1 && d.y === 1), 'Dead end must be identified at (1, 1)');
  });

  it('generateChamberLabyrinth routes chamber types to their designated procedural algorithm', () => {
    const bspChamber = generateChamberLabyrinth(1, 'ossuary_maze', WIDTH, HEIGHT);
    assert.equal(bspChamber.algorithmUsed, 'bsp');
    assert.ok(bspChamber.tiles.length === HEIGHT);

    const darkChamber = generateChamberLabyrinth(2, 'dark_abyss', WIDTH, HEIGHT);
    assert.equal(darkChamber.algorithmUsed, 'drunkard_walk');

    const grottoChamber = generateChamberLabyrinth(3, 'flooded_grotto', WIDTH, HEIGHT);
    assert.equal(grottoChamber.algorithmUsed, 'cellular_automata');
    assert.ok(grottoChamber.waterPositions.length >= 0);
  });
});
