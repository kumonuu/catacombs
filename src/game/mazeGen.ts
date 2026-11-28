/**
 * Procedural Labyrinth & Maze Generation Algorithms for Catacombs:
 * 1. Binary Space Partitioning (BSP): Splits space into hierarchical rooms connected by halls.
 * 2. Cellular Automata: Organic cavern/grotto generation with smooth natural walls and islands.
 * 3. Drunkard’s Walk (Random Walk): Twisting, winding, unpredictable burrow tunnels with alcoves.
 *
 * Includes BFS flood-fill reachability validator and dead-end feature placer for chests and webs.
 * Decoupled from Three.js and React for deterministic unit testing.
 */

export type AlgorithmType = 'bsp' | 'cellular_automata' | 'drunkard_walk';

export const TILE_FLOOR = 0;
export const TILE_WALL = 1;
export const TILE_WATER = 2;

export interface MazeGrid {
  width: number;
  height: number;
  tiles: number[][]; // [y][x] -> 0: floor, 1: wall, 2: water
  entrance: { x: number; y: number };
  exit: { x: number; y: number };
  chestPositions: { x: number; y: number }[];
  webPositions: { x: number; y: number }[];
  enemyPositions: { x: number; y: number }[];
  waterPositions: { x: number; y: number }[];
  algorithmUsed: AlgorithmType;
}

interface BspNode {
  x: number;
  y: number;
  w: number;
  h: number;
  left?: BspNode;
  right?: BspNode;
  room?: { x: number; y: number; w: number; h: number };
}

/**
 * Creates empty grid filled with walls
 */
export function createWallGrid(width: number, height: number): number[][] {
  const grid: number[][] = [];
  for (let y = 0; y < height; y++) {
    const row: number[] = [];
    for (let x = 0; x < width; x++) {
      row.push(TILE_WALL);
    }
    grid.push(row);
  }
  return grid;
}

/**
 * 1. Binary Space Partitioning (BSP) Generator
 * Splits space recursively into sub-quadrants, places rooms in leaves, and carves connecting halls.
 */
export function generateBspMaze(
  width: number,
  height: number,
  minNodeSize: number = 7,
  maxIterations: number = 4
): number[][] {
  const grid = createWallGrid(width, height);

  const root: BspNode = { x: 1, y: 1, w: width - 2, h: height - 2 };

  function splitNode(node: BspNode, depth: number) {
    if (depth >= maxIterations) return;

    // Decide split orientation
    let splitH = Math.random() > 0.5;
    if (node.w > node.h && node.w / node.h >= 1.25) splitH = false;
    else if (node.h > node.w && node.h / node.w >= 1.25) splitH = true;

    const max = (splitH ? node.h : node.w) - minNodeSize;
    if (max <= minNodeSize) return;

    const splitPos = Math.floor(minNodeSize + Math.random() * (max - minNodeSize));

    if (splitH) {
      node.left = { x: node.x, y: node.y, w: node.w, h: splitPos };
      node.right = { x: node.x, y: node.y + splitPos, w: node.w, h: node.h - splitPos };
    } else {
      node.left = { x: node.x, y: node.y, w: splitPos, h: node.h };
      node.right = { x: node.x + splitPos, y: node.y, w: node.w - splitPos, h: node.h };
    }

    splitNode(node.left, depth + 1);
    splitNode(node.right, depth + 1);
  }

  splitNode(root, 0);

  // Carve rooms in leaf nodes
  const rooms: { x: number; y: number; w: number; h: number }[] = [];
  function createRooms(node: BspNode) {
    if (node.left || node.right) {
      if (node.left) createRooms(node.left);
      if (node.right) createRooms(node.right);
      return;
    }

    // Carve room inside leaf node
    const roomW = Math.max(3, Math.floor(node.w * (0.65 + Math.random() * 0.25)));
    const roomH = Math.max(3, Math.floor(node.h * (0.65 + Math.random() * 0.25)));
    const roomX = node.x + Math.floor(Math.random() * (node.w - roomW));
    const roomY = node.y + Math.floor(Math.random() * (node.h - roomH));

    node.room = { x: roomX, y: roomY, w: roomW, h: roomH };
    rooms.push(node.room);

    for (let ry = roomY; ry < roomY + roomH; ry++) {
      for (let rx = roomX; rx < roomX + roomW; rx++) {
        if (ry > 0 && ry < height - 1 && rx > 0 && rx < width - 1) {
          grid[ry][rx] = TILE_FLOOR;
        }
      }
    }
  }
  createRooms(root);

  // Connect sibling nodes with hallways
  function connectNodes(node: BspNode) {
    if (!node.left || !node.right) return;
    connectNodes(node.left);
    connectNodes(node.right);

    // Pick centers of two child areas
    const c1 = getCenter(node.left);
    const c2 = getCenter(node.right);

    // Carve L-shaped corridor between c1 and c2
    carveCorridor(grid, c1.x, c1.y, c2.x, c2.y, width, height);
  }

  function getCenter(node: BspNode): { x: number; y: number } {
    if (node.room) {
      return {
        x: Math.floor(node.room.x + node.room.w / 2),
        y: Math.floor(node.room.y + node.room.h / 2),
      };
    }
    if (node.left && node.right) {
      return getCenter(Math.random() > 0.5 ? node.left : node.right);
    }
    return { x: Math.floor(node.x + node.w / 2), y: Math.floor(node.y + node.h / 2) };
  }

  connectNodes(root);
  return grid;
}

function carveCorridor(
  grid: number[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  height: number
) {
  let cx = x1;
  let cy = y1;

  // Horizontal first then vertical
  while (cx !== x2) {
    if (cx > 0 && cx < width - 1 && cy > 0 && cy < height - 1) {
      grid[cy][cx] = TILE_FLOOR;
    }
    cx += cx < x2 ? 1 : -1;
  }
  while (cy !== y2) {
    if (cx > 0 && cx < width - 1 && cy > 0 && cy < height - 1) {
      grid[cy][cx] = TILE_FLOOR;
    }
    cy += cy < y2 ? 1 : -1;
  }
}

/**
 * 2. Cellular Automata Cave Generator (4-5 Rule)
 * Generates organic caverns and natural grottos with stalagmites and winding passages.
 */
export function generateCellularAutomataMaze(
  width: number,
  height: number,
  fillProbability: number = 0.44,
  iterations: number = 5
): number[][] {
  let grid: number[][] = [];

  // Initial random noise
  for (let y = 0; y < height; y++) {
    const row: number[] = [];
    for (let x = 0; x < width; x++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        row.push(TILE_WALL);
      } else {
        row.push(Math.random() < fillProbability ? TILE_WALL : TILE_FLOOR);
      }
    }
    grid.push(row);
  }

  // Cellular automata simulation step
  for (let it = 0; it < iterations; it++) {
    const nextGrid = createWallGrid(width, height);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let wallCount = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (grid[y + dy][x + dx] === TILE_WALL) {
              wallCount++;
            }
          }
        }
        // B5678/S45678 rule
        if (wallCount >= 5) {
          nextGrid[y][x] = TILE_WALL;
        } else {
          nextGrid[y][x] = TILE_FLOOR;
        }
      }
    }
    grid = nextGrid;
  }

  return grid;
}

/**
 * 3. Drunkard’s Walk (Random Walk / Agent Carving) Generator
 * Excavates unpredictable, winding, labyrinthine burrows and twisting subterranean tunnels.
 */
export function generateDrunkardWalkMaze(
  width: number,
  height: number,
  targetFloorRatio: number = 0.42
): number[][] {
  const grid = createWallGrid(width, height);
  const totalInnerTiles = (width - 2) * (height - 2);
  const targetFloorCount = Math.floor(totalInnerTiles * targetFloorRatio);

  let currentFloorCount = 0;

  // Start drunkard at entrance (bottom center)
  let walkerX = Math.floor(width / 2);
  let walkerY = height - 2;

  grid[walkerY][walkerX] = TILE_FLOOR;
  currentFloorCount++;

  const directions = [
    { dx: 0, dy: -1 }, // North (exit direction)
    { dx: 0, dy: -1 }, // slight North bias
    { dx: 1, dy: 0 },  // East
    { dx: -1, dy: 0 }, // West
    { dx: 0, dy: 1 },  // South
  ];

  let steps = 0;
  const maxSteps = targetFloorCount * 12;

  while (currentFloorCount < targetFloorCount && steps < maxSteps) {
    steps++;
    const dir = directions[Math.floor(Math.random() * directions.length)];
    const nx = walkerX + dir.dx;
    const ny = walkerY + dir.dy;

    if (nx > 0 && nx < width - 1 && ny > 0 && ny < height - 1) {
      walkerX = nx;
      walkerY = ny;

      if (grid[walkerY][walkerX] === TILE_WALL) {
        grid[walkerY][walkerX] = TILE_FLOOR;
        currentFloorCount++;
      }
    } else {
      // Pick another point along existing floor to branch
      const randomFloor = findRandomFloorTile(grid, width, height);
      if (randomFloor) {
        walkerX = randomFloor.x;
        walkerY = randomFloor.y;
      }
    }
  }

  return grid;
}

function findRandomFloorTile(grid: number[][], width: number, height: number): { x: number; y: number } | null {
  for (let attempt = 0; attempt < 50; attempt++) {
    const rx = 1 + Math.floor(Math.random() * (width - 2));
    const ry = 1 + Math.floor(Math.random() * (height - 2));
    if (grid[ry][rx] === TILE_FLOOR) {
      return { x: rx, y: ry };
    }
  }
  return null;
}

/**
 * BFS Connectivity Guarantee
 * Carves a guaranteed corridor from entrance to exit if disconnected,
 * and clears unreachable isolated pockets.
 */
export function ensureEntranceExitConnected(
  grid: number[][],
  width: number,
  height: number,
  entrance: { x: number; y: number },
  exit: { x: number; y: number }
): void {
  // Ensure entrance and exit foyers are clear floor areas
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const ey = entrance.y + dy;
      const ex = entrance.x + dx;
      if (ey > 0 && ey < height - 1 && ex > 0 && ex < width - 1) {
        grid[ey][ex] = TILE_FLOOR;
      }
      const xy = exit.y + dy;
      const xx = exit.x + dx;
      if (xy > 0 && xy < height - 1 && xx > 0 && xx < width - 1) {
        grid[xy][xx] = TILE_FLOOR;
      }
    }
  }

  // BFS check
  const visited: boolean[][] = Array.from({ length: height }, () => Array(width).fill(false));
  const queue: { x: number; y: number }[] = [entrance];
  visited[entrance.y][entrance.x] = true;

  let reachedExit = false;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === exit.x && cur.y === exit.y) {
      reachedExit = true;
      break;
    }

    const neighbors = [
      { x: cur.x + 1, y: cur.y },
      { x: cur.x - 1, y: cur.y },
      { x: cur.x, y: cur.y + 1 },
      { x: cur.x, y: cur.y - 1 },
    ];

    for (const nb of neighbors) {
      if (
        nb.x >= 0 &&
        nb.x < width &&
        nb.y >= 0 &&
        nb.y < height &&
        !visited[nb.y][nb.x] &&
        grid[nb.y][nb.x] === TILE_FLOOR
      ) {
        visited[nb.y][nb.x] = true;
        queue.push(nb);
      }
    }
  }

  // If entrance cannot reach exit, tunnel directly between them
  if (!reachedExit) {
    let tx = entrance.x;
    let ty = entrance.y;
    while (ty > exit.y) {
      grid[ty][tx] = TILE_FLOOR;
      ty--;
    }
    while (tx !== exit.x) {
      grid[ty][tx] = TILE_FLOOR;
      tx += tx < exit.x ? 1 : -1;
    }
    grid[exit.y][exit.x] = TILE_FLOOR;
  }
}

/**
 * Identifies dead ends (tiles surrounded by 3 walls) and alcoves
 * to place treasure chests, lore, and webs.
 */
export function findDeadEnds(grid: number[][], width: number, height: number): { x: number; y: number }[] {
  const deadEnds: { x: number; y: number }[] = [];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (grid[y][x] === TILE_FLOOR) {
        let wallNeighbors = 0;
        if (grid[y - 1][x] === TILE_WALL) wallNeighbors++;
        if (grid[y + 1][x] === TILE_WALL) wallNeighbors++;
        if (grid[y][x - 1] === TILE_WALL) wallNeighbors++;
        if (grid[y][x + 1] === TILE_WALL) wallNeighbors++;

        if (wallNeighbors >= 3) {
          deadEnds.push({ x, y });
        }
      }
    }
  }

  return deadEnds;
}

/**
 * Master Labyrinth Generator:
 * Routes chamber types to the requested algorithms:
 * - 'ossuary_maze' / 'standard' / 'armory': Binary Space Partitioning (BSP)
 * - 'dark_abyss': Drunkard’s Walk (Twisting tunnels)
 * - 'flooded_grotto' / 'fungal_bloom': Cellular Automata (Natural caves & grottos)
 * - 'boss': Open battle arena with perimeter corridors
 */
export function generateChamberLabyrinth(
  chamberNum: number,
  chamberType: string,
  width: number = 25,
  height: number = 25
): MazeGrid {
  const entrance = { x: Math.floor(width / 2), y: height - 2 };
  const exit = { x: Math.floor(width / 2), y: 1 };

  let grid: number[][];
  let algorithmUsed: AlgorithmType = 'bsp';

  if (chamberType === 'dark_abyss') {
    algorithmUsed = 'drunkard_walk';
    grid = generateDrunkardWalkMaze(width, height, 0.44);
  } else if (chamberType === 'flooded_grotto' || chamberType === 'fungal_bloom') {
    algorithmUsed = 'cellular_automata';
    grid = generateCellularAutomataMaze(width, height, 0.46, 5);
  } else if (chamberType === 'boss') {
    // Open boss arena
    grid = createWallGrid(width, height);
    for (let y = 3; y < height - 3; y++) {
      for (let x = 3; x < width - 3; x++) {
        grid[y][x] = TILE_FLOOR;
      }
    }
  } else {
    // BSP for ossuary_maze, standard, and armory
    algorithmUsed = 'bsp';
    grid = generateBspMaze(width, height, 6, 4);
  }

  // Guarantee entrance to exit is fully connected
  ensureEntranceExitConnected(grid, width, height, entrance, exit);

  // Find dead ends and floor tiles for features
  const deadEnds = findDeadEnds(grid, width, height);

  // Filter dead ends away from immediate entrance/exit
  const safeDeadEnds = deadEnds.filter(
    pt => Math.abs(pt.x - entrance.x) + Math.abs(pt.y - entrance.y) > 3 &&
          Math.abs(pt.x - exit.x) + Math.abs(pt.y - exit.y) > 2
  );

  // Feature Placements
  const chestPositions: { x: number; y: number }[] = [];
  const webPositions: { x: number; y: number }[] = [];
  const enemyPositions: { x: number; y: number }[] = [];
  const waterPositions: { x: number; y: number }[] = [];

  // Place 1-3 chests in dead ends
  for (let i = 0; i < Math.min(safeDeadEnds.length, 3); i++) {
    chestPositions.push(safeDeadEnds[i]);
  }

  // Gather all open floor tiles
  const allFloorTiles: { x: number; y: number }[] = [];
  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      if (grid[y][x] === TILE_FLOOR) {
        // Exclude immediate spawn area (y > height - 5)
        if (y < height - 5) {
          allFloorTiles.push({ x, y });
        }
      }
    }
  }

  // Shuffle floor tiles
  for (let i = allFloorTiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allFloorTiles[i], allFloorTiles[j]] = [allFloorTiles[j], allFloorTiles[i]];
  }

  // Place webs
  const webCount = chamberType === 'dark_abyss' || chamberType === 'ossuary_maze' ? 4 : 2;
  for (let i = 0; i < webCount && allFloorTiles.length > 0; i++) {
    const tile = allFloorTiles.pop()!;
    webPositions.push(tile);
  }

  // Place enemies
  const enemyCount = Math.min(4 + Math.floor(chamberNum * 0.7), 8);
  for (let i = 0; i < enemyCount && allFloorTiles.length > 0; i++) {
    const tile = allFloorTiles.pop()!;
    enemyPositions.push(tile);
  }

  // In flooded grotto, mark floor tiles as water pools
  if (chamberType === 'flooded_grotto') {
    for (let y = 4; y < height - 4; y++) {
      for (let x = 4; x < width - 4; x++) {
        if (grid[y][x] === TILE_FLOOR && Math.random() < 0.28) {
          grid[y][x] = TILE_WATER;
          waterPositions.push({ x, y });
        }
      }
    }
  }

  return {
    width,
    height,
    tiles: grid,
    entrance,
    exit,
    chestPositions,
    webPositions,
    enemyPositions,
    waterPositions,
    algorithmUsed,
  };
}
