/**
 * 3D Scene Manager and Realtime Simulation for Catacombs.
 * Expansive Update:
 * - Complex maze-like chamber networks with internal corridors and dead ends
 * - Varied room types: Dark Abyss (torch radius, glowworms), Flooded Grotto (puddles, dripping water), Fungal Bloom, Ossuary Maze
 * - Diverse enemy archetypes: Vengeful/Sorrowful/Frenzied/Serene Souls, Weaver Spiders (spin webs), Scorpions, Glowworms, Skeleton Archers/Mages/Juggernauts
 * - Destructible spider webs (dissolved by Acid Spit)
 * - Interactive Sarcophagus Chests with loot and lore
 * - Multiple unique Bosses: Goliath, Dreadbat, Abyssal Olm, Velvet Worm
 * - Snappy WASD-aligned character rotation so ranged attacks never miss
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createCobblestoneTexture,
  createWallTexture,
  createBotflyLarvaModel,
  createBoneMechModel,
  createSoulModel,
  createSpiderModel,
  createScorpionModel,
  createGlowwormModel,
  createSkeletonModel,
  createBossGoliathModel,
  createBossDreadbatModel,
  createBossOlmModel,
  createBossVelvetWormModel,
  createSpiderWebMesh,
  createTreasureChest,
  createPuddleMesh,
  createMushroomCluster,
  createPillar,
  createTorchSconce,
  createEliteAuraMesh,
  createAcidVentHazardMesh,
  createBoneSpikesHazardMesh,
  createNecroticRuneHazardMesh,
} from './proceduralModels.ts';
import { sound } from './audio.ts';
import {
  PlayerStats,
  EnemyType,
  ChamberType,
  devourEnemy,
  calculateDamage,
  isPlayerTrappedInWeb,
  damageWebWithAttack,
  generateChestLoot,
  WebEntity,
  ChestEntity,
  StatusEffectType,
  ActiveStatusEffect,
  applyStatusEffect,
  updateStatusEffects,
  StaggerState,
  calculateStaggerThreshold,
  applyStaggerDamage,
  updateStagger,
  PlaystyleArchetype,
  PlayerPlaystyleProfile,
  createInitialPlaystyleProfile,
  classifyPlaystyle,
  calculatePlayerPowerLevel,
  computeEliteSpawnCount,
  HazardType,
  HazardEntity,
  AABB2D,
  resolveCircleWallCollision,
} from './rules.ts';
import {
  generateChamberLabyrinth,
  MazeGrid,
  TILE_WALL,
  TILE_FLOOR,
  TILE_WATER,
} from './mazeGen.ts';
import {
  ExploredChamberSnapshot,
  MinimapLiveState,
  createExploredGrid,
  getVisionRadiusTiles,
  recordChamberSnapshot,
  revealFogOfWar,
  worldToMazeGrid,
} from './minimap.ts';
import {
  EnemyFSMState,
  GridCoord,
  buildOccupancyGrid,
  computeContextSteering,
  findNearestNavigableTile,
  findPathWithCrowdPenalty,
  hasGridLineOfSight,
  planEnemyGoapAction,
  selectReactiveEnemyType,
  updateEnemyFSM,
} from './enemyAI.ts';

export interface SceneCallbacks {
  onPlayerUpdate: (stats: PlayerStats) => void;
  onEnemyDevoured: (enemyName: string, drops: { itemId: string; count: number }[], soulGain: number) => void;
  onLootPickup: (item: { itemId: string; count: number }) => void;
  onChamberCleared: (chamberNum: number) => void;
  onChamberEnter: (chamberNum: number, chamberType: ChamberType) => void;
  onGameOver: (metrics: { chambersCleared: number; enemiesDevoured: number; score: number }) => void;
  onLoreDiscovered: (loreId: string) => void;
  onPromptDevour: (canDevour: boolean, targetEnemyName?: string) => void;
  onPromptChest: (canOpen: boolean) => void;
  onBossUpdate: (boss: { name: string; hp: number; maxHp: number; stagger?: number; maxStagger?: number; isStaggered?: boolean } | null) => void;
  onPlayerWebbed: (isWebbed: boolean) => void;
  onStatusUpdate?: (effects: ActiveStatusEffect[]) => void;
  onCombatNotice?: (text: string, color?: string) => void;
  onEnemyEncountered?: (enemyType: EnemyType) => void;
  onEnemySlain?: (enemyType: EnemyType) => void;
  onThreatUpdate?: (info: { power: number; playstyle: PlaystyleArchetype; eliteCount: number }) => void;
}

interface Projectile {
  mesh: THREE.Mesh;
  light?: THREE.PointLight;
  pos: THREE.Vector3;
  velocity: THREE.Vector3;
  damage: number;
  isPlayer: boolean;
  type: 'acid' | 'bone_missile' | 'soul_orb' | 'bone_arrow' | 'magic_bolt' | 'water_torrent' | 'sonic_screech';
  life: number;
}

interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  decay: number;
}

interface Corpse {
  id: string;
  name: string;
  type: EnemyType;
  pos: THREE.Vector3;
  group: THREE.Group;
  drops: { itemId: string; count: number }[];
  soulValue: number;
  devoured: boolean;
}

interface LiveEnemy {
  id: string;
  name: string;
  type: EnemyType;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  radius: number;
  isElite: boolean;
  isRanged: boolean;
  pos: THREE.Vector3;
  group: THREE.Group;
  state: EnemyFSMState;
  windupTimer: number;
  cooldownTimer: number;
  attackRange: number;
  drops: { itemId: string; count: number }[];
  soulValue: number;
  isDead: boolean;
  isDevoured: boolean;
  animPhase: number;
  subParts?: any;
  stagger: StaggerState;
  rangedCooldown: number;
  // Tactical AI & Crowd Steering fields
  lastKnownPos: THREE.Vector3;
  searchTimer: number;
  patrolOrigin: THREE.Vector3;
  patrolTarget: THREE.Vector3;
  patrolWaitTimer: number;
  path: GridCoord[];
  pathTimer: number;
  flankOffset: number;
  lungeCooldown: number;
  lungeTelegraphTimer: number;
  lungeActiveTimer: number;
  lungeDir: THREE.Vector3;
  lungeRing?: THREE.Mesh;
  hazardCooldown: number;
  tookDamageRecently: boolean;
  eliteAura?: ReturnType<typeof createEliteAuraMesh>;
  glowwormParts?: ReturnType<typeof createGlowwormModel>;
}

interface LiveHazard {
  data: HazardEntity;
  group: THREE.Group;
  telegraphRing: THREE.Mesh;
  plume?: THREE.Mesh;
  spikesGroup?: THREE.Group;
  crystal?: THREE.Mesh;
}

export class CatacombsEngine {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  public isSoftwareGl: boolean = false;
  private frameId: number = 0;
  private isDisposed: boolean = false;
  public isPaused: boolean = false;
  private invulnerableTimer: number = 2.0;
  public activeStatusEffects: ActiveStatusEffect[] = [];

  // Lighting rigs
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private playerLantern!: THREE.PointLight;

  // Player state & models
  public playerStats: PlayerStats;
  public unlockedTraits: string[] = [];
  public inventory: Record<string, number> = {};
  private playerPos = new THREE.Vector3(0, 0, 0);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerFacing = 0;
  private isDashing = false;
  private dashTimer = 0;
  private attackCooldown = 0;
  private abilityCooldown = 0;
  private isTrappedInWeb = false;
  private lastNoiseTimer = 0;

  // Adaptive Difficulty & Playstyle Profiling
  private playstyleProfile: PlayerPlaystyleProfile = createInitialPlaystyleProfile();
  private currentPlaystyle: PlaystyleArchetype = 'balanced';

  // 3D Player Groups
  private larvaModel!: ReturnType<typeof createBotflyLarvaModel>;
  private boneMechModel!: ReturnType<typeof createBoneMechModel>;
  private activePlayerMesh!: THREE.Group;

  // Chambers & level data
  public currentChamberNum: number = 1;
  public currentChamberType: ChamberType = 'standard';
  public hasBioBulb: boolean = false;
  private chamberWidth = 36;
  private chamberHeight = 36;
  private chamberGroup = new THREE.Group();
  private wallColliders: THREE.Box3[] = [];
  private wallAABBs: AABB2D[] = [];
  private enemies: LiveEnemy[] = [];
  private corpses: Corpse[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private webs: { data: WebEntity; mesh: THREE.Mesh }[] = [];
  private hazards: LiveHazard[] = [];
  private chests: { data: ChestEntity; group: THREE.Group; lid: THREE.Mesh }[] = [];
  private doorMeshes: { north?: THREE.Mesh } = {};
  private isChamberCleared = false;
  private enemiesDevouredCount = 0;

  // Minimap & Bestiary tracking
  private currentMaze: MazeGrid | null = null;
  private exploredGrid: boolean[][] = [];
  private chamberHistory: ExploredChamberSnapshot[] = [];
  private loreMarkers: { x: number; z: number; discovered: boolean }[] = [];
  private encounteredInRun = new Set<EnemyType>();

  // Input states
  public keysPressed = new Set<string>();
  public virtualMove = { x: 0, y: 0 };
  public virtualAim = { x: 0, y: 0 };
  private mouseWorldTarget = new THREE.Vector3();
  private raycaster = new THREE.Raycaster();
  private mouseNdc = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Camera damping
  private cameraTarget = new THREE.Vector3(0, 0, 0);
  private cameraTrauma = 0;

  // Reusable vectors to eliminate GC in render loop
  private readonly _vec3A = new THREE.Vector3();
  private readonly _vec3B = new THREE.Vector3();
  private readonly _boxA = new THREE.Box3();

  constructor(container: HTMLElement, playerStats: PlayerStats, traits: string[], callbacks: SceneCallbacks) {
    this.container = container;
    this.playerStats = { ...playerStats };
    this.unlockedTraits = [...traits];
    this.callbacks = callbacks;

    if (this.unlockedTraits.includes('trait_clockwork_scavenger')) {
      this.inventory['bone_fragment'] = 2;
      this.inventory['ancient_gear'] = 1;
    }

    this.initThree();
    this.setupChamber(this.currentChamberNum);
    this.bindEvents();
    this.startLoop();
  }

  private initThree() {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060508);
    this.scene.fog = new THREE.FogExp2(0x060508, 0.038);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    this.camera.position.set(0, 17, 14);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {}

    this.hemiLight = new THREE.HemisphereLight(0x445566, 0x111118, 0.65);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffeedd, 0.95);
    this.dirLight.position.set(12, 22, 10);
    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      this.dirLight.shadow.camera.near = 5;
      this.dirLight.shadow.camera.far = 45;
      const d = 20;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.dirLight);

    // Player Dynamic Torch / Lantern light (critical in Dark Abyss rooms)
    this.playerLantern = new THREE.PointLight(0xffaa44, 1.8, 11);
    this.scene.add(this.playerLantern);

    // Build Player Models
    this.larvaModel = createBotflyLarvaModel();
    this.boneMechModel = createBoneMechModel();

    this.activePlayerMesh = this.larvaModel.group;
    this.scene.add(this.larvaModel.group);
    this.scene.add(this.boneMechModel.group);
    this.boneMechModel.group.visible = false;

    this.scene.add(this.chamberGroup);
  }

  /**
   * Generates maze corridors, room themes, chests, webs, and enemy archetypes
   */
  public setupChamber(chamberNum: number) {
    this.currentChamberNum = chamberNum;
    this.isChamberCleared = false;
    this.invulnerableTimer = 0.5;
    this.callbacks.onBossUpdate(null);

    // Clear old chamber props, enemies, corpses, projectiles, webs, hazards, chests
    while (this.chamberGroup.children.length > 0) {
      const obj = this.chamberGroup.children[0];
      this.chamberGroup.remove(obj);
    }
    this.enemies.forEach(e => {
      this.scene.remove(e.group);
      if (e.lungeRing) this.scene.remove(e.lungeRing);
    });
    this.corpses.forEach(c => this.scene.remove(c.group));
    this.projectiles.forEach(p => this.scene.remove(p.mesh));
    this.particles.forEach(p => this.scene.remove(p.mesh));
    this.webs.forEach(w => this.scene.remove(w.mesh));
    this.hazards.forEach(h => this.scene.remove(h.group));
    this.chests.forEach(c => this.scene.remove(c.group));

    this.enemies = [];
    this.corpses = [];
    this.projectiles = [];
    this.particles = [];
    this.webs = [];
    this.hazards = [];
    this.chests = [];
    this.wallColliders = [];
    this.wallAABBs = [];

    // Determine room type based on chamber number & progression
    let roomType: ChamberType = 'standard';
    if (chamberNum % 5 === 0) {
      roomType = 'boss';
    } else if (chamberNum % 4 === 1 && chamberNum > 1) {
      roomType = 'dark_abyss';
    } else if (chamberNum % 4 === 2) {
      roomType = 'flooded_grotto';
    } else if (chamberNum % 4 === 3) {
      roomType = 'fungal_bloom';
    } else {
      roomType = 'ossuary_maze';
    }
    this.currentChamberType = roomType;

    // Generate Procedural Labyrinth via BSP, Cellular Automata, or Drunkard's Walk
    const maze = generateChamberLabyrinth(chamberNum, roomType, 25, 25);
    this.currentMaze = maze;
    this.exploredGrid = createExploredGrid(maze.width, maze.height);
    this.loreMarkers = [];
    const tileSize = this.chamberWidth / maze.width; // 36 / 25 = 1.44
    const toWorldX = (gx: number) => (gx - (maze.width - 1) / 2) * tileSize;
    const toWorldZ = (gy: number) => (gy - (maze.height - 1) / 2) * tileSize;

    // Reset player position to chamber entrance
    this.playerPos.set(toWorldX(maze.entrance.x), 0, toWorldZ(maze.entrance.y));
    this.playerVel.set(0, 0, 0);
    this.playerFacing = 0; // facing North
    revealFogOfWar(
      this.exploredGrid,
      maze.entrance.x,
      maze.entrance.y,
      getVisionRadiusTiles(roomType, this.hasBioBulb)
    );

    // Adjust lighting based on room type
    if (roomType === 'dark_abyss') {
      // Moderate exponential fog so player lantern & Glowworm bioluminescent beacons illuminate corridors
      this.scene.fog = new THREE.FogExp2(0x020104, 0.052);
      this.hemiLight.intensity = 0.09;
      this.dirLight.intensity = 0.06;
      this.playerLantern.intensity = 3.2;
      this.playerLantern.distance = 11.0;
    } else if (roomType === 'flooded_grotto') {
      this.scene.fog = new THREE.FogExp2(0x061118, 0.04);
      this.hemiLight.intensity = 0.55;
      this.dirLight.intensity = 0.85;
      this.playerLantern.intensity = 1.2;
      this.playerLantern.distance = 12.0;
    } else {
      this.scene.fog = new THREE.FogExp2(0x060508, 0.038);
      this.hemiLight.intensity = 0.65;
      this.dirLight.intensity = 0.95;
      this.playerLantern.intensity = 1.4;
      this.playerLantern.distance = 11.0;
    }

    // 1. Procedural Floor
    const floorTex = createCobblestoneTexture();
    floorTex.repeat.set(6, 6);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: roomType === 'flooded_grotto' ? 0.3 : 0.75,
      metalness: 0.1,
    });
    const floorGeo = new THREE.PlaneGeometry(this.chamberWidth, this.chamberHeight);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    this.chamberGroup.add(floorMesh);

    // 2. Perimeter Boundary Walls
    const wallTex = createWallTexture();
    wallTex.repeat.set(4, 1);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.8,
      metalness: 0.05,
    });

    const wallHeight = 4.5;
    const halfW = this.chamberWidth / 2;
    const halfH = this.chamberHeight / 2;

    const createWallBlock = (w: number, d: number, x: number, z: number) => {
      const geo = new THREE.BoxGeometry(w, wallHeight, d);
      const mesh = new THREE.Mesh(geo, wallMat);
      mesh.position.set(x, wallHeight / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.chamberGroup.add(mesh);

      // Register exact wall collider box (without over-inflation)
      const minX = x - w / 2;
      const maxX = x + w / 2;
      const minZ = z - d / 2;
      const maxZ = z + d / 2;
      const box = new THREE.Box3(
        new THREE.Vector3(minX, 0, minZ),
        new THREE.Vector3(maxX, wallHeight, maxZ)
      );
      this.wallColliders.push(box);
      this.wallAABBs.push({ minX, maxX, minZ, maxZ });
    };

    // North Wall with Exit Door
    createWallBlock(halfW - 3, 1.2, -halfW / 2 - 1.5, -halfH);
    createWallBlock(halfW - 3, 1.2, halfW / 2 + 1.5, -halfH);

    // Exit Gate Grate
    const northDoorGeo = new THREE.BoxGeometry(5.2, 3.8, 0.4);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x4a4440, metalness: 0.7, roughness: 0.3 });
    const northDoor = new THREE.Mesh(northDoorGeo, doorMat);
    northDoor.position.set(0, 1.9, -halfH);
    this.chamberGroup.add(northDoor);
    this.doorMeshes.north = northDoor;

    // South Wall (Entrance)
    createWallBlock(halfW - 3, 1.2, -halfW / 2 - 1.5, halfH);
    createWallBlock(halfW - 3, 1.2, halfW / 2 + 1.5, halfH);

    // East & West Outer Walls
    createWallBlock(1.2, this.chamberHeight, halfW, 0);
    createWallBlock(1.2, this.chamberHeight, -halfW, 0);

    // 3. Procedural Maze Interior Walls: BSP, Cellular Automata, or Drunkard's Walk
    if (roomType !== 'boss') {
      // Build internal labyrinth walls from maze.tiles
      for (let gy = 1; gy < maze.height - 1; gy++) {
        let runStart = -1;
        for (let gx = 1; gx < maze.width - 1; gx++) {
          if (maze.tiles[gy][gx] === TILE_WALL) {
            if (runStart === -1) runStart = gx;
          } else {
            if (runStart !== -1) {
              const runLen = gx - runStart;
              const blockW = runLen * tileSize;
              const blockX = toWorldX((runStart + gx - 1) / 2);
              const blockZ = toWorldZ(gy);
              createWallBlock(blockW, tileSize, blockX, blockZ);
              runStart = -1;
            }
          }
        }
        if (runStart !== -1) {
          const runLen = (maze.width - 1) - runStart;
          const blockW = runLen * tileSize;
          const blockX = toWorldX((runStart + maze.width - 2) / 2);
          const blockZ = toWorldZ(gy);
          createWallBlock(blockW, tileSize, blockX, blockZ);
        }
      }
    } else {
      // Boss arena: grand pillars around the center
      const bossPillars = [
        [-9, -9], [9, -9],
        [-9, 9], [9, 9],
      ];
      bossPillars.forEach(([px, pz]) => {
        const pillar = createPillar();
        pillar.position.set(px, 0, pz);
        this.chamberGroup.add(pillar);
        const box = new THREE.Box3(
          new THREE.Vector3(px - 1.0, 0, pz - 1.0),
          new THREE.Vector3(px + 1.0, wallHeight, pz + 1.0)
        );
        this.wallColliders.push(box);
        this.wallAABBs.push({ minX: px - 1.0, maxX: px + 1.0, minZ: pz - 1.0, maxZ: pz + 1.0 });
      });
    }

    // 4. Room Theme Environmental Features
    if (roomType === 'flooded_grotto') {
      // Water Puddles and pools from Cellular Automata simulation
      for (const wp of maze.waterPositions) {
        const puddle = createPuddleMesh(tileSize * 1.6, tileSize * 1.6);
        puddle.position.set(toWorldX(wp.x), 0.02, toWorldZ(wp.y));
        this.chamberGroup.add(puddle);
      }
      const mainPond = createPuddleMesh(8, 7);
      mainPond.position.set(0, 0.02, 0);
      this.chamberGroup.add(mainPond);
    } else if (roomType === 'fungal_bloom') {
      // Bioluminescent Mushrooms
      const mushroomPositions = [
        [-7, -7], [7, -5], [-8, 4], [6, 8], [-2, -10],
      ];
      mushroomPositions.forEach(([mx, mz]) => {
        const shroom = createMushroomCluster();
        shroom.position.set(mx, 0, mz);
        this.chamberGroup.add(shroom);
      });
    }

    // 5. Wall Torches
    if (roomType !== 'dark_abyss') {
      const torchPositions = [
        [-6, -halfH + 0.6], [6, -halfH + 0.6],
        [-halfW + 0.6, -6], [-halfW + 0.6, 6],
        [halfW - 0.6, -6], [halfW - 0.6, 6],
      ];
      torchPositions.forEach(([tx, tz]) => {
        const torch = createTorchSconce();
        torch.group.position.set(tx, 2.2, tz);
        this.chamberGroup.add(torch.group);
      });
    }

    // 6. Interactive Sarcophagus Chests in Maze Alcoves & Dead Ends
    this.spawnChests(chamberNum, roomType, maze.chestPositions, toWorldX, toWorldZ);

    // 7. Spider Webs (Can be melted with Acid Spit)
    this.spawnSpiderWebs(roomType, maze.webPositions, toWorldX, toWorldZ);

    // 7b. Dynamic Environmental Hazards (Acid Vents, Bone Spikes, Necrotic Runes)
    this.spawnChamberHazards(chamberNum, roomType, maze, toWorldX, toWorldZ);

    // 8. Spawn Enemies / Bosses with Reactive Roster & Elites
    if (roomType === 'boss') {
      this.spawnBossEncounter(chamberNum);
    } else {
      this.spawnVariedEnemies(chamberNum, roomType, maze.enemyPositions, toWorldX, toWorldZ);
    }

    // 9. Lore Clues
    if (chamberNum === 1) {
      this.spawnLorePedestal('lore_mother_wing', 0, -4);
    } else if (chamberNum === 2) {
      this.spawnLorePedestal('lore_father_chitin', -5, 0);
    } else if (chamberNum === 3) {
      this.spawnLorePedestal('lore_scholar_journal_1', 6, -3);
    }

    this.chamberHistory = recordChamberSnapshot(this.chamberHistory, this.buildChamberSnapshot());
    this.callbacks.onChamberEnter(chamberNum, roomType);
    this.emitThreatUpdate();
  }

  private spawnChests(
    chamberNum: number,
    roomType: ChamberType,
    positions?: { x: number; y: number }[],
    toWorldX?: (gx: number) => number,
    toWorldZ?: (gy: number) => number
  ) {
    let chestCoords: { x: number; z: number }[] = [];
    if (positions && positions.length > 0 && toWorldX && toWorldZ) {
      chestCoords = positions.map(p => ({ x: toWorldX(p.x), z: toWorldZ(p.y) }));
    } else {
      chestCoords = [
        { x: -11, z: -8 },
        { x: 11, z: 8 },
      ];
    }

    chestCoords.forEach((coord, idx) => {
      const chestObj = createTreasureChest();
      chestObj.group.position.set(coord.x, 0, coord.z);
      this.scene.add(chestObj.group);

      const loot = generateChestLoot(chamberNum, roomType);
      const chestData: ChestEntity = {
        id: `chest_${chamberNum}_${idx}`,
        x: coord.x,
        z: coord.z,
        isOpened: false,
        loot,
      };

      this.chests.push({
        data: chestData,
        group: chestObj.group,
        lid: chestObj.lid,
      });
    });
  }

  private spawnSpiderWebs(
    roomType: ChamberType,
    positions?: { x: number; y: number }[],
    toWorldX?: (gx: number) => number,
    toWorldZ?: (gy: number) => number
  ) {
    let webSpots: { x: number; z: number; r: number }[] = [];
    if (positions && positions.length > 0 && toWorldX && toWorldZ) {
      webSpots = positions.map(p => ({ x: toWorldX(p.x), z: toWorldZ(p.y), r: 2.2 }));
    } else {
      webSpots = [
        { x: -5, z: 4, r: 2.2 },
        { x: 5, z: 4, r: 2.2 },
        { x: 0, z: -5, r: 2.5 },
      ];
    }
    webSpots.forEach((spot, idx) => {
      const mesh = createSpiderWebMesh(spot.r);
      mesh.position.set(spot.x, 0.03, spot.z);
      this.scene.add(mesh);

      this.webs.push({
        data: {
          id: `web_${idx}`,
          x: spot.x,
          z: spot.z,
          radius: spot.r,
          hp: 30,
          isDestroyed: false,
        },
        mesh,
      });
    });
  }

  private spawnLorePedestal(loreId: string, x: number, z: number) {
    const pedGroup = new THREE.Group();
    pedGroup.position.set(x, 0, z);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x332e3b, roughness: 0.8 });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x55ffcc,
      emissive: 0x22eeaa,
      emissiveIntensity: 1.5,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 0.9, 8), stoneMat);
    base.position.y = 0.45;
    pedGroup.add(base);

    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.1), runeMat);
    tablet.position.set(0, 1.15, 0);
    tablet.rotation.y = Math.PI / 4;
    pedGroup.add(tablet);

    const light = new THREE.PointLight(0x44ffcc, 1.2, 4);
    light.position.set(0, 1.4, 0);
    pedGroup.add(light);

    pedGroup.userData = { isLore: true, loreId };
    this.loreMarkers.push({ x, z, discovered: false });
    this.chamberGroup.add(pedGroup);
  }

  private emitThreatUpdate() {
    const power = calculatePlayerPowerLevel(this.playerStats, this.currentChamberNum, this.unlockedTraits);
    this.currentPlaystyle = classifyPlaystyle(this.playstyleProfile);
    const eliteCount = this.enemies.filter((e) => !e.isDead && e.isElite).length;
    this.callbacks.onThreatUpdate?.({
      power,
      playstyle: this.currentPlaystyle,
      eliteCount,
    });
  }

  private addHazardAt(type: HazardType, x: number, z: number, idSuffix: string) {
    const safePos = resolveCircleWallCollision(x, z, 0.7, this.wallAABBs);
    const radius = type === 'necrotic_rune' ? 1.9 : 1.65;
    let built:
      | { group: THREE.Group; telegraphRing: THREE.Mesh; plume?: THREE.Mesh; spikesGroup?: THREE.Group; crystal?: THREE.Mesh };

    if (type === 'acid_vent') {
      built = createAcidVentHazardMesh(radius);
    } else if (type === 'bone_spikes') {
      built = createBoneSpikesHazardMesh(radius);
    } else {
      built = createNecroticRuneHazardMesh(radius);
    }

    built.group.position.set(safePos.x, 0, safePos.z);
    this.scene.add(built.group);

    this.hazards.push({
      data: {
        id: `hazard_${this.currentChamberNum}_${idSuffix}`,
        type,
        x: safePos.x,
        z: safePos.z,
        radius,
        state: 'idle',
        timer: 1.5 + Math.random() * 2.5,
        isDestroyed: false,
      },
      group: built.group,
      telegraphRing: built.telegraphRing,
      plume: built.plume,
      spikesGroup: built.spikesGroup,
      crystal: built.crystal,
    });
  }

  private spawnChamberHazards(
    chamberNum: number,
    roomType: ChamberType,
    maze: MazeGrid,
    toWorldX: (gx: number) => number,
    toWorldZ: (gy: number) => number
  ) {
    const hazardCount = roomType === 'boss' ? 3 : Math.min(2 + Math.floor(chamberNum / 2), 4);
    const candidateTiles: GridCoord[] = [];

    for (let gy = 3; gy < maze.height - 4; gy++) {
      for (let gx = 3; gx < maze.width - 3; gx++) {
        if (maze.tiles[gy][gx] === TILE_FLOOR) {
          const distEnt = Math.hypot(gx - maze.entrance.x, gy - maze.entrance.y);
          const distExit = Math.hypot(gx - maze.exit.x, gy - maze.exit.y);
          if (distEnt > 4 && distExit > 3) {
            candidateTiles.push({ gx, gy });
          }
        }
      }
    }

    for (let i = candidateTiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidateTiles[i], candidateTiles[j]] = [candidateTiles[j], candidateTiles[i]];
    }

    const themeOrder: HazardType[] =
      roomType === 'fungal_bloom' || roomType === 'flooded_grotto'
        ? ['acid_vent', 'necrotic_rune', 'bone_spikes']
        : roomType === 'dark_abyss' || roomType === 'boss'
        ? ['necrotic_rune', 'bone_spikes', 'acid_vent']
        : ['bone_spikes', 'acid_vent', 'necrotic_rune'];

    for (let i = 0; i < hazardCount && i < candidateTiles.length; i++) {
      const tile = candidateTiles[i];
      const hType = themeOrder[i % themeOrder.length];
      this.addHazardAt(hType, toWorldX(tile.gx), toWorldZ(tile.gy), `${i}`);
    }
  }

  private spawnVariedEnemies(
    chamberNum: number,
    roomType: ChamberType,
    positions?: { x: number; y: number }[],
    toWorldX?: (gx: number) => number,
    toWorldZ?: (gy: number) => number
  ) {
    const playerPower = calculatePlayerPowerLevel(this.playerStats, chamberNum, this.unlockedTraits);
    this.currentPlaystyle = classifyPlaystyle(this.playstyleProfile);
    const extraEnemyCount = playerPower >= 4.5 ? 1 : 0;
    const baseCount = positions && positions.length > 0 ? positions.length : Math.min(4 + Math.floor(chamberNum * 0.7), 8);
    const count = baseCount + extraEnemyCount;

    // Archetype selection pool based on room type
    const possibleTypes: EnemyType[] = [];
    if (roomType === 'dark_abyss') {
      possibleTypes.push('glowworm', 'soul_frenzied', 'skel_archer');
    } else if (roomType === 'flooded_grotto') {
      possibleTypes.push('soul_sorrowful', 'scorpion', 'spider_weaver');
    } else if (roomType === 'fungal_bloom') {
      possibleTypes.push('spider_weaver', 'soul_serene', 'skel_mage');
    } else {
      possibleTypes.push('skel_swordsman', 'skel_juggernaut', 'soul_vengeful', 'spider_grave');
    }

    const eliteTarget = computeEliteSpawnCount(chamberNum, playerPower);
    let elitesAssigned = 0;
    const flankOffsets = [-0.62, 0.62, -0.35, 0.35, 0];

    for (let i = 0; i < count; i++) {
      const type = selectReactiveEnemyType(
        possibleTypes,
        i,
        this.currentPlaystyle,
        playerPower,
        roomType
      );

      let gx = 12;
      let gy = 8;
      if (positions && positions[i % positions.length]) {
        gx = positions[i % positions.length].x;
        gy = positions[i % positions.length].y;
      }

      // Validate spawn coordinate on navigable maze tile & push out of wall AABBs
      let x = ((i % 3) - 1) * 6 + (Math.random() - 0.5) * 2.4;
      let z = -2 - Math.floor(i / 3) * 4 - Math.random() * 1.5;
      if (this.currentMaze && toWorldX && toWorldZ) {
        const validTile = findNearestNavigableTile(this.currentMaze.tiles, gx, gy);
        x = toWorldX(validTile.gx) + (i >= (positions?.length || 0) ? (Math.random() - 0.5) * 0.8 : 0);
        z = toWorldZ(validTile.gy) + (i >= (positions?.length || 0) ? (Math.random() - 0.5) * 0.8 : 0);
      }

      const canBeElite = type !== 'glowworm' && elitesAssigned < eliteTarget && i >= (roomType === 'dark_abyss' ? 2 : 0);
      const isElite = canBeElite && (i % 2 === 1 || elitesAssigned < eliteTarget);
      if (isElite) elitesAssigned++;

      let modelGroup: THREE.Group;
      let hp = 35 + chamberNum * 6;
      let attack = 8 + chamberNum * 2;
      let speed = 3.2;
      let baseRadius = 0.48;
      let name = 'Crypt Entity';
      let attackRange = 2.0;
      let isRanged = false;
      let glowwormParts: ReturnType<typeof createGlowwormModel> | undefined;
      const drops: { itemId: string; count: number }[] = [];

      if (type.startsWith('soul_')) {
        const emotion = type.replace('soul_', '') as any;
        const soul = createSoulModel(emotion);
        modelGroup = soul.group;
        name = `${emotion.charAt(0).toUpperCase() + emotion.slice(1)} Soul`;
        hp = 30 + chamberNum * 5;
        attack = 12 + chamberNum * 2;
        attackRange = 7.8;
        isRanged = true;
        drops.push({ itemId: 'soul_ichor', count: 2 });
      } else if (type === 'scorpion') {
        const scorp = createScorpionModel();
        modelGroup = scorp.group;
        name = 'Venomous Scorpion';
        hp = 48 + chamberNum * 8;
        attack = 14 + chamberNum * 2;
        speed = 3.6;
        baseRadius = 0.55;
        drops.push({ itemId: 'chitin_plate', count: 2 }, { itemId: 'sinew', count: 1 });
      } else if (type === 'glowworm') {
        const worm = createGlowwormModel();
        modelGroup = worm.group;
        glowwormParts = worm;
        name = 'Abyssal Glowworm';
        hp = 26 + chamberNum * 4;
        attack = 6 + chamberNum;
        speed = 2.3;
        baseRadius = 0.42;
        drops.push({ itemId: 'soul_ichor', count: 1 });
      } else if (type === 'spider_weaver' || type === 'spider_grave') {
        const isWeaver = type === 'spider_weaver';
        const spider = createSpiderModel(isWeaver ? 'weaver' : 'grave');
        modelGroup = spider.group;
        name = isWeaver ? 'Weaver Spider' : 'Grave Spider';
        hp = 36 + chamberNum * 6;
        speed = 4.25;
        baseRadius = 0.48;
        drops.push({ itemId: 'spider_silk', count: isWeaver ? 3 : 1 }, { itemId: 'chitin_plate', count: 1 });
      } else {
        // Skeleton variants
        const skelKind = (type.replace('skel_', '') || 'swordsman') as any;
        const skel = createSkeletonModel(skelKind);
        modelGroup = skel.group;
        name = skelKind === 'archer' ? 'Crypt Archer' : skelKind === 'mage' ? 'Bone Lich' : skelKind === 'juggernaut' ? 'Tomb Juggernaut' : 'Crypt Swordsman';
        hp = skelKind === 'juggernaut' ? 68 + chamberNum * 10 : 45 + chamberNum * 7;
        attack = skelKind === 'archer' || skelKind === 'mage' ? 14 + chamberNum * 2 : 10 + chamberNum * 2;
        attackRange = skelKind === 'archer' || skelKind === 'mage' ? 8.8 : 2.2;
        isRanged = skelKind === 'archer' || skelKind === 'mage';
        baseRadius = skelKind === 'juggernaut' ? 0.62 : 0.48;
        drops.push({ itemId: 'bone_fragment', count: 2 + Math.floor(Math.random() * 2) });
        if (Math.random() < 0.5) drops.push({ itemId: 'ancient_gear', count: 1 });
        if (skelKind === 'juggernaut' || Math.random() < 0.4) drops.push({ itemId: 'tomb_iron', count: 1 });
      }

      let eliteAura: ReturnType<typeof createEliteAuraMesh> | undefined;
      if (isElite) {
        name = `Elite ${name}`;
        hp = Math.round(hp * 1.85);
        attack = Math.round(attack * 1.35);
        speed *= 1.12;
        baseRadius *= 1.25;
        modelGroup.scale.setScalar(1.42);
        eliteAura = createEliteAuraMesh();
        modelGroup.add(eliteAura.group);
        drops.push({ itemId: 'tomb_iron', count: 1 }, { itemId: 'soul_ichor', count: 2 });
      }

      // Resolve exact collision against maze walls on spawn so zero enemies ever clip into geometry
      const safeSpawn = resolveCircleWallCollision(x, z, baseRadius, this.wallAABBs);
      modelGroup.position.set(safeSpawn.x, 0, safeSpawn.z);
      this.scene.add(modelGroup);

      // Lunge shockwave telegraph ring for Elites / lungers
      let lungeRing: THREE.Mesh | undefined;
      if (isElite || !isRanged) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: isElite ? 0xffaa22 : 0xff3344,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        lungeRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 20), ringMat);
        lungeRing.rotation.x = -Math.PI / 2;
        lungeRing.position.set(safeSpawn.x, 0.05, safeSpawn.z);
        lungeRing.visible = false;
        this.scene.add(lungeRing);
      }

      const staggerMax = Math.round(calculateStaggerThreshold(type, chamberNum) * (isElite ? 1.6 : 1.0));
      const patrolDest = resolveCircleWallCollision(
        safeSpawn.x + (Math.random() - 0.5) * 4.5,
        safeSpawn.z + (Math.random() - 0.5) * 4.5,
        baseRadius,
        this.wallAABBs
      );

      this.enemies.push({
        id: `enemy_${chamberNum}_${i}`,
        name,
        type,
        hp,
        maxHp: hp,
        attack,
        defense: (isElite ? 4 : 2) + chamberNum,
        speed,
        radius: baseRadius,
        isElite,
        isRanged,
        pos: modelGroup.position,
        group: modelGroup,
        state: 'patrol',
        windupTimer: 0,
        cooldownTimer: 0,
        attackRange,
        drops,
        soulValue: (isElite ? 5 : 2) + (type.startsWith('soul_') ? 1 : 0),
        isDead: false,
        isDevoured: false,
        animPhase: Math.random() * Math.PI,
        stagger: {
          currentStagger: 0,
          maxStagger: staggerMax,
          isStaggered: false,
          staggerTimer: 0,
        },
        rangedCooldown: 0.8 + Math.random() * 1.1,
        lastKnownPos: new THREE.Vector3(safeSpawn.x, 0, safeSpawn.z),
        searchTimer: 0,
        patrolOrigin: new THREE.Vector3(safeSpawn.x, 0, safeSpawn.z),
        patrolTarget: new THREE.Vector3(patrolDest.x, 0, patrolDest.z),
        patrolWaitTimer: 0,
        path: [],
        pathTimer: Math.random() * 0.25,
        flankOffset: flankOffsets[i % flankOffsets.length],
        lungeCooldown: 1.5 + Math.random() * 1.5,
        lungeTelegraphTimer: 0,
        lungeActiveTimer: 0,
        lungeDir: new THREE.Vector3(0, 0, -1),
        lungeRing,
        hazardCooldown: 4.0 + Math.random() * 3.0,
        tookDamageRecently: false,
        eliteAura,
        glowwormParts,
      });
    }
  }

  private spawnBossEncounter(chamberNum: number) {
    const bossIndex = Math.floor(chamberNum / 5) % 4;
    let modelGroup: THREE.Group;
    let name: string;
    let type: EnemyType;
    let hp: number;
    let attack: number;
    let speed: number;
    let attackRange: number;
    let subParts: any = {};

    if (bossIndex === 1) {
      // Vampiric Dreadbat (Flying melee boss with sonic wave shrieks)
      const bat = createBossDreadbatModel();
      modelGroup = bat.group;
      name = 'Vesper the Flayed Monarch (Dreadbat)';
      type = 'boss_dreadbat';
      hp = 280 + chamberNum * 30;
      attack = 22;
      speed = 4.8;
      attackRange = 3.0;
      subParts = { leftWing: bat.leftWing, rightWing: bat.rightWing };
    } else if (bossIndex === 2) {
      // The Abyssal Olm (Blind pond-diving magical amphibian)
      const olm = createBossOlmModel();
      modelGroup = olm.group;
      name = 'The Abyssal Olm (Blind Sovereign)';
      type = 'boss_olm';
      hp = 320 + chamberNum * 35;
      attack = 25;
      speed = 3.6;
      attackRange = 8.0;
      subParts = { segments: olm.segments, isSubmerged: false, submergeTimer: 0 };
    } else if (bossIndex === 3) {
      // The Great Velvet Worm (14-segment winding constrictor)
      const worm = createBossVelvetWormModel();
      modelGroup = worm.group;
      name = 'Peripatus the Ancient (Velvet Worm)';
      type = 'boss_velvet_worm';
      hp = 360 + chamberNum * 40;
      attack = 26;
      speed = 3.2;
      attackRange = 3.5;
      subParts = { segments: worm.segments };
    } else {
      // The Ossuary Goliath
      const goliath = createBossGoliathModel();
      modelGroup = goliath.group;
      name = 'The Ossuary Goliath';
      type = 'boss_goliath';
      hp = 300 + chamberNum * 35;
      attack = 24;
      speed = 2.5;
      attackRange = 3.5;
      subParts = { maceArm: goliath.maceArm };
    }

    modelGroup.position.set(0, 0, -5);
    this.scene.add(modelGroup);

    const drops = [
      { itemId: 'bone_fragment', count: 6 },
      { itemId: 'ancient_gear', count: 3 },
      { itemId: 'tomb_iron', count: 2 },
      { itemId: 'soul_ichor', count: 5 },
      { itemId: 'chitin_plate', count: 3 },
    ];

    const bossStaggerMax = calculateStaggerThreshold(type, chamberNum);
    this.enemies.push({
      id: `boss_${chamberNum}`,
      name,
      type,
      hp,
      maxHp: hp,
      attack,
      defense: 6 + chamberNum,
      speed,
      radius: 1.05,
      isElite: false,
      isRanged: type === 'boss_olm',
      pos: modelGroup.position,
      group: modelGroup,
      state: 'chase',
      windupTimer: 0,
      cooldownTimer: 0,
      attackRange,
      drops,
      soulValue: 20,
      isDead: false,
      isDevoured: false,
      animPhase: 0,
      subParts,
      stagger: {
        currentStagger: 0,
        maxStagger: bossStaggerMax,
        isStaggered: false,
        staggerTimer: 0,
      },
      rangedCooldown: 2.5,
      lastKnownPos: new THREE.Vector3(0, 0, 8),
      searchTimer: 0,
      patrolOrigin: new THREE.Vector3(0, 0, -5),
      patrolTarget: new THREE.Vector3(0, 0, -5),
      patrolWaitTimer: 0,
      path: [],
      pathTimer: 0,
      flankOffset: 0,
      lungeCooldown: 3.0,
      lungeTelegraphTimer: 0,
      lungeActiveTimer: 0,
      lungeDir: new THREE.Vector3(0, 0, 1),
      hazardCooldown: 5.0,
      tookDamageRecently: false,
    });

    this.callbacks.onBossUpdate({
      name,
      hp,
      maxHp: hp,
      stagger: 0,
      maxStagger: bossStaggerMax,
      isStaggered: false,
    });
  }

  public activateBoneMech(duration: number = 35) {
    this.playerStats.activeForm = 'bone_mech';
    this.playerStats.formTimeLeft = duration;
    this.larvaModel.group.visible = false;
    this.boneMechModel.group.visible = true;
    this.activePlayerMesh = this.boneMechModel.group;

    sound.playMechActivate();
    this.spawnParticleBurst(this.playerPos, 25, 0xd4ceb6);
  }

  public revertToLarva() {
    this.playerStats.activeForm = 'larva';
    this.playerStats.formTimeLeft = 0;
    this.boneMechModel.group.visible = false;
    this.larvaModel.group.visible = true;
    this.activePlayerMesh = this.larvaModel.group;
  }

  public devourNearbyCorpse(): boolean {
    const devourRange = 2.8;
    for (const corpse of this.corpses) {
      if (!corpse.devoured && corpse.pos.distanceTo(this.playerPos) <= devourRange) {
        corpse.devoured = true;
        this.enemiesDevouredCount++;

        const enemyObj = {
          id: corpse.id,
          name: corpse.name,
          type: corpse.type,
          hp: 0,
          maxHp: 50,
          attack: 10,
          defense: 2,
          speed: 3,
          isDead: true,
          isDevoured: false,
          drops: corpse.drops,
          soulValue: corpse.soulValue,
        };

        const result = devourEnemy(this.playerStats, enemyObj, this.unlockedTraits);
        this.playerStats = result.updatedPlayer;

        for (const drop of result.drops) {
          this.inventory[drop.itemId] = (this.inventory[drop.itemId] || 0) + drop.count;
          this.callbacks.onLootPickup(drop);
        }

        sound.playDevourSound();
        this.spawnParticleBurst(corpse.pos, 20, 0x992222);
        this.spawnParticleBurst(corpse.pos, 15, 0x44ffcc);

        corpse.group.scale.set(0.2, 0.2, 0.2);
        corpse.group.position.y = -0.3;

        this.callbacks.onEnemyDevoured(corpse.name, result.drops, result.soulEssenceGained);
        this.callbacks.onPlayerUpdate(this.playerStats);
        return true;
      }
    }
    return false;
  }

  public openNearbyChest(): boolean {
    for (const chest of this.chests) {
      if (!chest.data.isOpened && this.playerPos.distanceTo(chest.group.position) <= 2.4) {
        chest.data.isOpened = true;
        // Animate lid opening
        chest.lid.rotation.x = -Math.PI / 2.5;

        sound.playPickup();
        this.spawnParticleBurst(chest.group.position, 18, 0xffaa33);

        for (const drop of chest.data.loot) {
          this.inventory[drop.itemId] = (this.inventory[drop.itemId] || 0) + drop.count;
          this.callbacks.onLootPickup(drop);
        }

        this.chamberHistory = recordChamberSnapshot(this.chamberHistory, this.buildChamberSnapshot());
        this.callbacks.onPromptChest(false);
        return true;
      }
    }
    return false;
  }

  public playerAttack() {
    const statusState = updateStatusEffects(this.activeStatusEffects, 0);
    if (!statusState.canAct) return;
    if (this.attackCooldown > 0) return;
    const isMech = this.playerStats.activeForm === 'bone_mech';
    this.attackCooldown = isMech ? 0.35 : 0.28;
    this.playstyleProfile.meleeAttacks += 1;
    this.lastNoiseTimer = 1.25;

    if (isMech) {
      sound.playMechPunch();
      this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.3);
    } else {
      sound.playBite();
    }

    const attackReach = isMech ? 2.6 : 1.9;
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.playerFacing);
    const attackCenter = this._vec3A.copy(this.playerPos).addScaledVector(forward, attackReach * 0.7);

    // Damage enemies
    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;
      if (enemy.pos.distanceTo(attackCenter) <= attackReach) {
        const damage = calculateDamage(
          this.playerStats.attackPower + (isMech ? 18 : 0),
          enemy.defense,
          isMech
        );
        this.damageEnemy(enemy, damage, forward, isMech ? 45 : 20);
      }
    }

    // Bone Mech attacks crush webs and shatter necrotic rune crystals
    if (isMech) {
      for (const w of this.webs) {
        if (!w.data.isDestroyed && attackCenter.distanceTo(new THREE.Vector3(w.data.x, 0, w.data.z)) <= w.data.radius + 1.0) {
          damageWebWithAttack(w.data, 'mech_slam');
          this.scene.remove(w.mesh);
          this.spawnParticleBurst(w.mesh.position, 12, 0xffffff);
        }
      }
      for (const h of this.hazards) {
        if (
          !h.data.isDestroyed &&
          h.data.type === 'necrotic_rune' &&
          attackCenter.distanceTo(new THREE.Vector3(h.data.x, 0, h.data.z)) <= h.data.radius + 0.8
        ) {
          h.data.isDestroyed = true;
          this.scene.remove(h.group);
          this.spawnParticleBurst(new THREE.Vector3(h.data.x, 0.8, h.data.z), 18, 0xc084fc);
          this.callbacks.onCombatNotice?.('RUNIC OBELISK SHATTERED!', '#c084fc');
        }
      }
    }
  }

  public playerAbility() {
    const statusState = updateStatusEffects(this.activeStatusEffects, 0);
    if (!statusState.canAct) return;
    if (this.abilityCooldown > 0) return;
    this.abilityCooldown = 0.55;
    this.playstyleProfile.rangedAcidShots += 1;
    this.lastNoiseTimer = 1.1;

    const isMech = this.playerStats.activeForm === 'bone_mech';
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.playerFacing);

    if (isMech) {
      sound.playMechPunch();
      for (let i = -1; i <= 1; i++) {
        const dir = forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.2);
        this.spawnProjectile(this.playerPos.clone().add(new THREE.Vector3(0, 1.4, 0)), dir, 32, true, 'bone_missile');
      }
    } else {
      if (this.playerStats.biomatter < 8 && !this.inventory['spider_silk']) return;
      this.playerStats.biomatter = Math.max(0, this.playerStats.biomatter - 8);
      this.callbacks.onPlayerUpdate(this.playerStats);

      sound.playAcidSpit();
      this.spawnProjectile(this.playerPos.clone().add(new THREE.Vector3(0, 0.4, 0)), forward, 22, true, 'acid');
    }
  }

  public playerDash() {
    const statusState = updateStatusEffects(this.activeStatusEffects, 0);
    if (!statusState.canDash) {
      this.callbacks.onCombatNotice?.('CANNOT DASH WHILE AFFLICTED!', '#ffaa00');
      return;
    }
    if (this.isDashing || this.dashTimer > 0) return;
    this.isDashing = true;
    this.dashTimer = 0.5;
    this.playstyleProfile.dashes += 1;
    this.lastNoiseTimer = 1.2;

    sound.playDash();
    const moveDir = this._vec3A.set(0, 0, 0);
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) moveDir.z -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) moveDir.z += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) moveDir.x -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) moveDir.x += 1;

    if (Math.abs(this.virtualMove.x) > 0.1 || Math.abs(this.virtualMove.y) > 0.1) {
      moveDir.x = this.virtualMove.x;
      moveDir.z = this.virtualMove.y;
    }

    if (moveDir.lengthSq() < 0.01) {
      moveDir.set(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.playerFacing);
    } else {
      moveDir.normalize();
    }

    this.playerVel.copy(moveDir).multiplyScalar(16);
    this.spawnParticleBurst(this.playerPos, 12, 0xd4ceb6);
  }

  private spawnProjectile(pos: THREE.Vector3, dir: THREE.Vector3, damage: number, isPlayer: boolean, type: any) {
    let geo: THREE.BufferGeometry;
    let mat: THREE.Material;
    let speed = 14;

    if (type === 'acid') {
      geo = new THREE.SphereGeometry(0.2, 6, 6);
      mat = new THREE.MeshBasicMaterial({ color: 0x33ff44 });
      speed = 16;
    } else if (type === 'bone_missile') {
      geo = new THREE.ConeGeometry(0.12, 0.5, 6);
      geo.rotateX(Math.PI / 2);
      mat = new THREE.MeshStandardMaterial({ color: 0xe6e1cc, roughness: 0.5 });
      speed = 18;
    } else if (type === 'bone_arrow') {
      geo = new THREE.CylinderGeometry(0.04, 0.04, 0.7, 4);
      geo.rotateX(Math.PI / 2);
      mat = new THREE.MeshBasicMaterial({ color: 0xe2d9cc });
      speed = 15;
    } else if (type === 'magic_bolt') {
      geo = new THREE.SphereGeometry(0.22, 6, 6);
      mat = new THREE.MeshBasicMaterial({ color: 0xbb33ff });
      speed = 10;
    } else if (type === 'sonic_screech') {
      geo = new THREE.RingGeometry(0.3, 0.6, 8);
      geo.rotateX(-Math.PI / 2);
      mat = new THREE.MeshBasicMaterial({ color: 0xff3366, side: THREE.DoubleSide });
      speed = 12;
    } else {
      // soul orb / water torrent
      geo = new THREE.SphereGeometry(0.24, 6, 6);
      mat = new THREE.MeshBasicMaterial({ color: 0x44ffcc });
      speed = 8;
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      pos: mesh.position,
      velocity: dir.normalize().multiplyScalar(speed),
      damage,
      isPlayer,
      type,
      life: 2.5,
    });
  }

  private damageEnemy(enemy: LiveEnemy, damage: number, knockbackDir?: THREE.Vector3, staggerDmg: number = 18) {
    if (enemy.isDead) return;

    let effectiveDamage = damage;
    if (enemy.stagger.isStaggered) {
      effectiveDamage = Math.round(damage * 1.5);
      this.spawnParticleBurst(enemy.pos, 14, 0xffea00);
      this.callbacks.onCombatNotice?.('CRITICAL HIT! +50%', '#ffea00');
    }

    enemy.hp -= effectiveDamage;
    enemy.tookDamageRecently = true;
    enemy.lastKnownPos.copy(this.playerPos);
    sound.playEnemyHit();

    // Stagger progression
    const staggerRes = applyStaggerDamage(enemy.stagger, staggerDmg);
    enemy.stagger = staggerRes.updatedState;

    if (staggerRes.justStaggered) {
      sound.playStagger();
      enemy.state = 'staggered';
      enemy.lungeTelegraphTimer = 0;
      enemy.lungeActiveTimer = 0;
      if (enemy.lungeRing) enemy.lungeRing.visible = false;
      this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.35);
      this.spawnParticleBurst(enemy.pos, 25, 0xffd700);
      this.callbacks.onCombatNotice?.(`${enemy.name} STAGGERED!`, '#ffd700');
    }

    if (knockbackDir) {
      enemy.pos.addScaledVector(knockbackDir, enemy.stagger.isStaggered ? 0.8 : 0.4);
      const resolvedKnock = resolveCircleWallCollision(enemy.pos.x, enemy.pos.z, enemy.radius, this.wallAABBs);
      enemy.pos.x = resolvedKnock.x;
      enemy.pos.z = resolvedKnock.z;
    }

    this.spawnParticleBurst(enemy.pos, 8, 0xaa2222);

    if (enemy.type.startsWith('boss_')) {
      this.callbacks.onBossUpdate({
        name: enemy.name,
        hp: Math.max(0, enemy.hp),
        maxHp: enemy.maxHp,
        stagger: enemy.stagger.currentStagger,
        maxStagger: enemy.stagger.maxStagger,
        isStaggered: enemy.stagger.isStaggered,
      });
    }

    if (enemy.hp <= 0 && !enemy.isDead) {
      enemy.isDead = true;
      enemy.state = 'dead';
      if (enemy.lungeRing) enemy.lungeRing.visible = false;
      this.recordEncounter(enemy.type);
      this.callbacks.onEnemySlain?.(enemy.type);

      enemy.group.rotation.x = Math.PI / 2;
      enemy.group.position.y = 0.15;

      this.corpses.push({
        id: enemy.id,
        name: enemy.name,
        type: enemy.type,
        pos: enemy.pos.clone(),
        group: enemy.group,
        drops: enemy.drops,
        soulValue: enemy.soulValue,
        devoured: false,
      });

      const allDead = this.enemies.every(e => e.isDead);
      if (allDead && !this.isChamberCleared) {
        this.isChamberCleared = true;
        sound.playDoorUnlock();
        this.chamberHistory = recordChamberSnapshot(this.chamberHistory, this.buildChamberSnapshot());
        this.callbacks.onChamberCleared(this.currentChamberNum);
        this.callbacks.onBossUpdate(null);
        if (this.doorMeshes.north) {
          this.doorMeshes.north.position.y = 5.0;
        }
      }
    }
  }

  private damagePlayer(amount: number, sourceEnemyType?: EnemyType, projectileType?: string) {
    if (this.playerStats.hp <= 0 || this.invulnerableTimer > 0) return;

    // Wake up from sleep upon taking damage
    if (this.activeStatusEffects.some(e => e.type === 'sleep')) {
      this.activeStatusEffects = this.activeStatusEffects.filter(e => e.type !== 'sleep');
      this.callbacks.onCombatNotice?.('WOKEN BY DAMAGE!', '#ffffff');
      this.callbacks.onStatusUpdate?.(this.activeStatusEffects);
    }

    const finalDmg = Math.max(1, amount - this.playerStats.defense);
    this.playerStats.hp = Math.max(0, this.playerStats.hp - finalDmg);
    this.invulnerableTimer = 0.35; // Brief i-frame after hit
    this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.4);

    sound.playEnemyHit();
    this.spawnParticleBurst(this.playerPos, 10, 0xdd4422);
    this.callbacks.onPlayerUpdate(this.playerStats);

    // Apply status effects based on attacker archetype
    if (sourceEnemyType === 'scorpion' || sourceEnemyType === 'spider_weaver') {
      this.applyStatusToPlayer('poison', 4.0, 'Venomous Chitin');
    } else if (sourceEnemyType === 'skel_mage' || projectileType === 'magic_bolt') {
      this.applyStatusToPlayer('burn', 3.0, 'Necrotic Fire');
    } else if (sourceEnemyType === 'glowworm' || sourceEnemyType === 'soul_frenzied' || projectileType === 'sonic_screech') {
      this.applyStatusToPlayer('paralysis', 2.5, 'Nerve Shock');
    } else if (sourceEnemyType === 'soul_sorrowful' || sourceEnemyType === 'soul_serene' || projectileType === 'water_torrent') {
      this.applyStatusToPlayer('sleep', 2.0, 'Soul Lethargy');
    }

    if (this.playerStats.hp <= 0) {
      this.checkPlayerDeath();
    }
  }

  private applyStatusToPlayer(type: StatusEffectType, duration: number, sourceName: string) {
    this.activeStatusEffects = applyStatusEffect(this.activeStatusEffects, type, duration, sourceName);
    sound.playAfflicted();
    const color = type === 'poison' ? 0x22ee44 : type === 'burn' ? 0xff5511 : type === 'paralysis' ? 0xffea00 : 0xaa66ff;
    this.spawnParticleBurst(this.playerPos.clone().add(new THREE.Vector3(0, 0.6, 0)), 14, color);
    this.callbacks.onCombatNotice?.(`AFFLICTED: ${type.toUpperCase()}!`, type === 'poison' ? '#22ee44' : type === 'burn' ? '#ff5511' : type === 'paralysis' ? '#ffea00' : '#aa66ff');
    this.callbacks.onStatusUpdate?.(this.activeStatusEffects);
  }

  private checkPlayerDeath() {
    if (this.unlockedTraits.includes('trait_spectral_chrysalis')) {
      const idx = this.unlockedTraits.indexOf('trait_spectral_chrysalis');
      this.unlockedTraits.splice(idx, 1);
      this.playerStats.hp = Math.round(this.playerStats.maxHp * 0.5);
      this.spawnParticleBurst(this.playerPos, 30, 0x44ffcc);
      this.callbacks.onPlayerUpdate(this.playerStats);
      return;
    }

    this.callbacks.onGameOver({
      chambersCleared: this.currentChamberNum - 1,
      enemiesDevoured: this.enemiesDevouredCount,
      score: (this.currentChamberNum - 1) * 200 + this.enemiesDevouredCount * 50,
    });
  }

  private spawnParticleBurst(pos: THREE.Vector3, count: number, colorHex: number) {
    const geo = new THREE.SphereGeometry(0.08, 4, 4);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos).add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.4,
        Math.random() * 0.5,
        (Math.random() - 0.5) * 0.4
      ));
      this.scene.add(mesh);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        Math.random() * 5 + 1,
        (Math.random() - 0.5) * 6
      );

      this.particles.push({
        mesh,
        velocity: vel,
        life: 0.6 + Math.random() * 0.4,
        maxLife: 0.8,
        decay: 1.0,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerdown', this.onPointerDown);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keysPressed.add(e.code);

    if (e.code === 'KeyE') {
      // Prioritize open chest if near chest, otherwise devour corpse
      if (!this.openNearbyChest()) {
        this.devourNearbyCorpse();
      }
    } else if (e.code === 'KeyQ') {
      this.playerAbility();
    } else if (e.code === 'Space') {
      this.playerDash();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private onResize = () => {
    if (!this.container || this.isDisposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.container.getBoundingClientRect();
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    this.raycaster.ray.intersectPlane(this.groundPlane, this.mouseWorldTarget);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.button === 0) {
      this.playerAttack();
    } else if (e.button === 2) {
      this.playerDash();
    }
  };

  private startLoop() {
    let lastTime = performance.now();

    const tick = () => {
      if (this.isDisposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      this.updateSimulation(dt);
      this.renderScene(dt);

      this.frameId = requestAnimationFrame(tick);
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private updateSimulation(dt: number) {
    if (this.isPaused) return;

    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }

    // Cooldowns & timers
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.abilityCooldown > 0) this.abilityCooldown -= dt;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) this.isDashing = false;
    }
    if (this.lastNoiseTimer > 0) this.lastNoiseTimer = Math.max(0, this.lastNoiseTimer - dt);

    if (this.playerStats.activeForm === 'bone_mech') {
      this.playstyleProfile.mechSeconds += dt;
    }

    if (this.playerStats.formTimeLeft > 0) {
      this.playerStats.formTimeLeft -= dt;
      if (this.playerStats.formTimeLeft <= 0) {
        this.revertToLarva();
      }
      this.callbacks.onPlayerUpdate(this.playerStats);
    }

    // Process Active Status Effects (Poison, Burn, Paralysis, Sleep)
    if (this.activeStatusEffects.length > 0) {
      const statusRes = updateStatusEffects(this.activeStatusEffects, dt);
      this.activeStatusEffects = statusRes.remainingEffects;

      if (statusRes.damageToDeal > 0) {
        this.playerStats.hp = Math.max(0, this.playerStats.hp - statusRes.damageToDeal);
        sound.playEnemyHit();
        this.spawnParticleBurst(this.playerPos.clone().add(new THREE.Vector3(0, 0.4, 0)), 8, 0x44dd44);
        this.callbacks.onPlayerUpdate(this.playerStats);
        if (this.playerStats.hp <= 0) {
          this.checkPlayerDeath();
        }
      }

      this.callbacks.onStatusUpdate?.(this.activeStatusEffects);
    }

    const currentStatus = updateStatusEffects(this.activeStatusEffects, 0);

    // Check if player is trapped in active spider web
    const webEntities = this.webs.map(w => w.data);
    this.isTrappedInWeb = isPlayerTrappedInWeb(this.playerPos.x, this.playerPos.z, webEntities);
    this.callbacks.onPlayerWebbed(this.isTrappedInWeb);

    // 1. Snappy WASD Movement & Responsive Rotation
    const moveX = (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight') ? 1 : 0) -
                  (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft') ? 1 : 0) +
                  this.virtualMove.x;
    const moveZ = (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown') ? 1 : 0) -
                  (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp') ? 1 : 0) +
                  this.virtualMove.y;

    const inputDir = this._vec3A.set(moveX, 0, moveZ);
    let speed = this.playerStats.speed * (this.playerStats.activeForm === 'bone_mech' ? 1.15 : 1.0);
    speed *= currentStatus.speedMultiplier;

    if (this.isTrappedInWeb) {
      speed *= 0.4; // 60% slow while inside webs
    }

    // Sleep immobilizes player completely
    if (!currentStatus.canAct) {
      speed = 0;
      this.playerVel.set(0, 0, 0);
    }

    if (inputDir.lengthSq() > 0.01 && currentStatus.canAct) {
      inputDir.normalize();
      const targetVel = inputDir.multiplyScalar(speed);
      this.playerVel.lerp(targetVel, 1 - Math.exp(-22 * dt)); // rapid response

      // Rotate forward (0,0,-1) around +Y to match inputDir: (-sin(f), 0, -cos(f)) = (inputDir.x, 0, inputDir.z)
      this.playerFacing = Math.atan2(-inputDir.x, -inputDir.z);
    } else {
      this.playerVel.lerp(new THREE.Vector3(0, 0, 0), 1 - Math.exp(-16 * dt));
    }

    // Apply movement with Circle-to-AABB wall collision and smooth sliding
    const playerRadius = this.playerStats.activeForm === 'bone_mech' ? 0.38 : 0.28;
    const nextPos = resolveCircleWallCollision(
      this.playerPos.x + this.playerVel.x * dt,
      this.playerPos.z + this.playerVel.z * dt,
      playerRadius,
      this.wallAABBs
    );
    this.playerPos.x = nextPos.x;
    this.playerPos.z = nextPos.z;

    // Outer Room boundary clamping
    const bound = this.chamberWidth / 2 - 1.2;
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -bound, bound);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -bound, bound);

    // North Door Chamber Exit
    if (this.isChamberCleared && this.playerPos.z < -bound + 0.5 && Math.abs(this.playerPos.x) < 2.6) {
      this.setupChamber(this.currentChamberNum + 1);
      return;
    }

    // Update active player mesh position & rotation
    this.activePlayerMesh.position.copy(this.playerPos);
    this.activePlayerMesh.rotation.y = this.playerFacing + (this.playerStats.activeForm === 'bone_mech' ? Math.PI : -Math.PI / 2);

    // Update torch light position to follow player
    this.playerLantern.position.set(this.playerPos.x, 1.8, this.playerPos.z);

    // Larva crawl undulation
    if (this.playerStats.activeForm === 'larva') {
      const crawlSpeed = this.playerVel.length() * 8;
      const time = performance.now() * 0.006;
      this.larvaModel.segments.forEach((seg, idx) => {
        seg.position.y = 0.25 + Math.sin(time + idx * 0.6) * 0.08 * (crawlSpeed > 0.5 ? 1 : 0.3);
      });
    }

    // Update Fog-of-War exploration for Minimap
    if (this.currentMaze) {
      const gridPos = worldToMazeGrid(
        this.playerPos.x,
        this.playerPos.z,
        this.chamberWidth,
        this.chamberHeight,
        this.currentMaze.width,
        this.currentMaze.height
      );
      const newlyRevealed = revealFogOfWar(
        this.exploredGrid,
        gridPos.gx,
        gridPos.gy,
        getVisionRadiusTiles(this.currentChamberType, this.hasBioBulb)
      );
      if (newlyRevealed > 0) {
        this.chamberHistory = recordChamberSnapshot(this.chamberHistory, this.buildChamberSnapshot());
      }
    }

    // 1b. Update Environmental Hazards (Acid Vents, Bone Spikes, Necrotic Runes)
    const nowSec = performance.now() * 0.001;
    for (const h of this.hazards) {
      if (h.data.isDestroyed) continue;
      h.data.timer -= dt;

      if (h.crystal) {
        h.crystal.rotation.y += dt * 1.8;
        h.crystal.position.y = 0.85 + Math.sin(nowSec * 3.0) * 0.1;
      }

      const distToHazard = Math.hypot(this.playerPos.x - h.data.x, this.playerPos.z - h.data.z);

      if (h.data.state === 'idle') {
        const ringMat = h.telegraphRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.25;
        if (h.spikesGroup) h.spikesGroup.position.y = -0.55;
        if (h.plume) (h.plume.material as THREE.MeshBasicMaterial).opacity = 0;

        if (h.data.timer <= 0 || distToHazard <= h.data.radius + 0.85) {
          h.data.state = 'telegraph';
          h.data.timer = 0.85;
        }
      } else if (h.data.state === 'telegraph') {
        const ringMat = h.telegraphRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.5 + Math.abs(Math.sin(nowSec * 14)) * 0.45;
        if (h.spikesGroup) h.spikesGroup.position.y = -0.35;
        if (h.data.timer <= 0) {
          h.data.state = 'active';
          h.data.timer = 1.05;
          if (distToHazard <= h.data.radius) {
            if (h.data.type === 'acid_vent') {
              this.damagePlayer(10 + this.currentChamberNum);
              this.applyStatusToPlayer('poison', 4.0, 'Acid Vent');
            } else if (h.data.type === 'bone_spikes') {
              this.damagePlayer(16 + this.currentChamberNum * 2);
              this.callbacks.onCombatNotice?.('IMPALED BY BONE SPIKES!', '#ef4444');
            } else {
              this.damagePlayer(12 + this.currentChamberNum);
              this.applyStatusToPlayer('paralysis', 2.0, 'Necrotic Sigil');
            }
          }
        }
      } else if (h.data.state === 'active') {
        const ringMat = h.telegraphRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.9;
        if (h.plume) (h.plume.material as THREE.MeshBasicMaterial).opacity = 0.48;
        if (h.spikesGroup) h.spikesGroup.position.y = 0.45;
        if (h.data.timer <= 0) {
          h.data.state = 'cooldown';
          h.data.timer = 3.2;
        }
      } else {
        // cooldown
        const ringMat = h.telegraphRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.18;
        if (h.plume) (h.plume.material as THREE.MeshBasicMaterial).opacity = 0;
        if (h.spikesGroup) h.spikesGroup.position.y = -0.55;
        if (h.data.timer <= 0) {
          h.data.state = 'idle';
          h.data.timer = 2.0 + Math.random() * 2.0;
        }
      }
    }

    // 2. Enemy AI: FSM + LOS + A* Crowd Penalty + GOAP + Context Steering + Elites
    const mazeTiles = this.currentMaze?.tiles;
    const gridW = this.currentMaze?.width ?? 25;
    const gridH = this.currentMaze?.height ?? 25;
    const tileSize = this.chamberWidth / gridW;
    const toWorldX = (gx: number) => (gx - (gridW - 1) / 2) * tileSize;
    const toWorldZ = (gy: number) => (gy - (gridH - 1) / 2) * tileSize;

    const playerPower = calculatePlayerPowerLevel(this.playerStats, this.currentChamberNum, this.unlockedTraits);
    const activePlaystyle = classifyPlaystyle(this.playstyleProfile);
    if (activePlaystyle !== this.currentPlaystyle) {
      this.currentPlaystyle = activePlaystyle;
      this.emitThreatUpdate();
    }

    const playerGridCoord = this.currentMaze
      ? worldToMazeGrid(this.playerPos.x, this.playerPos.z, this.chamberWidth, this.chamberHeight, gridW, gridH)
      : { gx: 12, gy: 12 };

    const enemyGridPositions: GridCoord[] = [];
    const livingEnemyList: LiveEnemy[] = [];
    for (const e of this.enemies) {
      if (!e.isDead) {
        livingEnemyList.push(e);
        if (this.currentMaze) {
          enemyGridPositions.push(
            worldToMazeGrid(e.pos.x, e.pos.z, this.chamberWidth, this.chamberHeight, gridW, gridH)
          );
        }
      }
    }
    const occupiedGrid = this.currentMaze ? buildOccupancyGrid(gridW, gridH, enemyGridPositions) : undefined;

    for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
      const enemy = this.enemies[eIdx];
      if (enemy.isDead) continue;

      const distToPlayer = enemy.pos.distanceTo(this.playerPos);
      if (distToPlayer <= 13 || enemy.hp < enemy.maxHp) {
        this.recordEncounter(enemy.type);
      }

      // Animate Elite Crown & Glowworm Bioluminescence
      if (enemy.eliteAura) {
        enemy.eliteAura.ring.rotation.z += dt * 1.6;
        enemy.eliteAura.pips.forEach((pip, pIdx) => {
          const ang = nowSec * 2.4 + (pIdx / 4) * Math.PI * 2;
          pip.position.x = Math.cos(ang) * 0.82;
          pip.position.z = Math.sin(ang) * 0.82;
          pip.position.y = 1.55 + Math.sin(nowSec * 4 + pIdx) * 0.1;
        });
      }
      if (enemy.glowwormParts) {
        const pulse = 0.85 + Math.sin(nowSec * 3.8 + enemy.animPhase) * 0.25;
        enemy.glowwormParts.light.intensity = 4.2 * pulse;
        enemy.glowwormParts.halo.scale.setScalar(0.95 + pulse * 0.15);
      }

      // Update Stagger State
      enemy.stagger = updateStagger(enemy.stagger, dt);
      if (enemy.stagger.isStaggered) {
        enemy.state = 'staggered';
        enemy.group.position.x = enemy.pos.x + (Math.random() - 0.5) * 0.08;
        enemy.group.position.z = enemy.pos.z + (Math.random() - 0.5) * 0.08;
        if (Math.random() < 0.25) {
          this.spawnParticleBurst(enemy.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 2, 0xffea00);
        }
        continue; // Staggered enemies are immobilized!
      } else if (enemy.state === 'staggered') {
        enemy.state = 'chase';
        enemy.group.position.copy(enemy.pos);
      }

      enemy.animPhase += dt * 4;
      if (enemy.rangedCooldown > 0) enemy.rangedCooldown -= dt;
      if (enemy.lungeCooldown > 0) enemy.lungeCooldown -= dt;
      if (enemy.hazardCooldown > 0) enemy.hazardCooldown -= dt;

      // Boss animations
      if (enemy.type === 'boss_dreadbat') {
        if (enemy.subParts?.leftWing && enemy.subParts?.rightWing) {
          const flap = Math.sin(enemy.animPhase * 3) * 0.5;
          enemy.subParts.leftWing.rotation.z = flap;
          enemy.subParts.rightWing.rotation.z = -flap;
        }
        enemy.group.position.y = 1.0 + Math.sin(enemy.animPhase) * 0.4;
      } else if (enemy.type === 'boss_olm') {
        if (enemy.subParts) {
          enemy.subParts.submergeTimer += dt;
          if (enemy.subParts.submergeTimer > 6.0) {
            enemy.subParts.submergeTimer = 0;
            enemy.subParts.isSubmerged = !enemy.subParts.isSubmerged;
            if (enemy.subParts.isSubmerged) {
              enemy.group.position.y = -1.2;
              this.spawnParticleBurst(enemy.pos, 15, 0x44aaff);
            } else {
              enemy.group.position.y = 0.0;
              this.spawnParticleBurst(enemy.pos, 20, 0x55ccff);
            }
          }
        }
      } else if (enemy.type === 'boss_velvet_worm') {
        if (enemy.subParts?.segments) {
          enemy.subParts.segments.forEach((seg: THREE.Mesh, sIdx: number) => {
            seg.position.x = Math.sin(enemy.animPhase + sIdx * 0.5) * 0.3;
          });
        }
      }

      // Active Lunge Shockwave Rush (if currently lunging)
      if (enemy.lungeActiveTimer > 0) {
        enemy.lungeActiveTimer -= dt;
        const lungeNext = resolveCircleWallCollision(
          enemy.pos.x + enemy.lungeDir.x * (enemy.speed * 2.75) * dt,
          enemy.pos.z + enemy.lungeDir.z * (enemy.speed * 2.75) * dt,
          enemy.radius,
          this.wallAABBs
        );
        enemy.pos.x = lungeNext.x;
        enemy.pos.z = lungeNext.z;
        if (enemy.pos.distanceTo(this.playerPos) <= enemy.radius + 0.85) {
          this.damagePlayer(Math.round(enemy.attack * 1.2), enemy.type);
          enemy.lungeActiveTimer = 0;
        }
        continue;
      }

      // Lunge Telegraph Windup (visible ground ring warning!)
      if (enemy.lungeTelegraphTimer > 0) {
        enemy.lungeTelegraphTimer -= dt;
        if (enemy.lungeRing) {
          enemy.lungeRing.visible = true;
          enemy.lungeRing.position.set(enemy.pos.x, 0.05, enemy.pos.z);
          const pulse = 1.0 + Math.sin(nowSec * 20) * 0.18;
          enemy.lungeRing.scale.setScalar(pulse);
        }
        enemy.group.lookAt(this.playerPos.x, enemy.pos.y, this.playerPos.z);
        if (enemy.lungeTelegraphTimer <= 0) {
          if (enemy.lungeRing) enemy.lungeRing.visible = false;
          enemy.lungeDir.copy(this.playerPos).sub(enemy.pos).setY(0).normalize();
          enemy.lungeActiveTimer = 0.42;
          enemy.lungeCooldown = enemy.isElite ? 4.2 : 5.5;
          sound.playDash();
          this.spawnParticleBurst(enemy.pos, 10, enemy.isElite ? 0xffaa22 : 0xff3344);
        }
        continue;
      }

      // Grid Line-of-Sight & Lightweight FSM (Patrol -> Chase -> Search -> Patrol)
      const eGrid = this.currentMaze
        ? worldToMazeGrid(enemy.pos.x, enemy.pos.z, this.chamberWidth, this.chamberHeight, gridW, gridH)
        : { gx: 12, gy: 12 };
      const hasLOS = mazeTiles
        ? hasGridLineOfSight(mazeTiles, eGrid.gx, eGrid.gy, playerGridCoord.gx, playerGridCoord.gy)
        : true;
      const visionRange = enemy.type.startsWith('boss_')
        ? 40
        : this.currentChamberType === 'dark_abyss'
        ? 8.5
        : 12.0;

      const allyAlerted = livingEnemyList.some(
        (other) =>
          other !== enemy &&
          other.state === 'chase' &&
          other.pos.distanceTo(enemy.pos) <= 6.2
      );

      const fsmRes = updateEnemyFSM({
        currentState: enemy.state,
        distToPlayer,
        hasLineOfSight: hasLOS,
        visionRange,
        playerMadeNoise: this.lastNoiseTimer > 0,
        hearingRange: 7.5,
        allyAlerted,
        tookDamageRecently: enemy.tookDamageRecently,
        searchTimer: enemy.searchTimer,
        dt,
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        lastKnownX: enemy.lastKnownPos.x,
        lastKnownZ: enemy.lastKnownPos.z,
        enemyX: enemy.pos.x,
        enemyZ: enemy.pos.z,
      });

      enemy.state = fsmRes.nextState;
      enemy.searchTimer = fsmRes.searchTimer;
      enemy.lastKnownPos.set(fsmRes.lastKnownX, 0, fsmRes.lastKnownZ);
      enemy.tookDamageRecently = false;

      // GOAP Tactical Action Selection
      const goap = planEnemyGoapAction({
        enemyType: enemy.type,
        fsmState: enemy.state,
        isRanged: enemy.isRanged,
        isElite: enemy.isElite,
        isBoss: enemy.type.startsWith('boss_'),
        distToPlayer,
        attackRange: enemy.attackRange,
        hasLineOfSight: hasLOS,
        attackCooldownReady: enemy.rangedCooldown <= 0,
        lungeCooldownReady: enemy.lungeCooldown <= 0,
        hazardCooldownReady: enemy.hazardCooldown <= 0,
        hpRatio: enemy.hp / enemy.maxHp,
        playstyle: activePlaystyle,
        playerPower,
      });

      // Execute GOAP Action
      if (goap.action === 'telegraphed_lunge') {
        enemy.lungeTelegraphTimer = 0.6;
        enemy.windupTimer = 0;
        continue;
      }

      if (goap.action === 'deploy_hazard') {
        enemy.hazardCooldown = enemy.isElite ? 6.5 : 8.5;
        if (enemy.type === 'spider_weaver' || !enemy.isRanged) {
          // Spin a fresh destructible web between enemy and player
          const midX = (enemy.pos.x + this.playerPos.x) * 0.5;
          const midZ = (enemy.pos.z + this.playerPos.z) * 0.5;
          const safeWeb = resolveCircleWallCollision(midX, midZ, 0.8, this.wallAABBs);
          const webMesh = createSpiderWebMesh(2.0);
          webMesh.position.set(safeWeb.x, 0.03, safeWeb.z);
          this.scene.add(webMesh);
          this.webs.push({
            data: { id: `web_live_${nowSec}`, x: safeWeb.x, z: safeWeb.z, radius: 2.0, hp: 25, isDestroyed: false },
            mesh: webMesh,
          });
          this.spawnParticleBurst(webMesh.position, 10, 0xffffff);
        } else {
          // Elite / Lich deploys temporary necrotic sigil near player
          this.addHazardAt('necrotic_rune', this.playerPos.x + (Math.random() - 0.5) * 2.5, this.playerPos.z + (Math.random() - 0.5) * 2.5, `cast_${Math.floor(nowSec * 10)}`);
          this.callbacks.onCombatNotice?.(`${enemy.name} CONJURED A RUNE!`, '#c084fc');
        }
      }

      if (goap.action === 'ranged_snipe' || goap.action === 'elite_volley' || goap.action === 'melee_strike') {
        enemy.windupTimer += dt;
        enemy.group.lookAt(this.playerPos.x, enemy.pos.y, this.playerPos.z);

        if (enemy.windupTimer >= 0.25) {
          const telegraphColor = enemy.isElite ? 0xffaa22 : enemy.type === 'skel_mage' ? 0xaa22ff : enemy.type === 'skel_archer' ? 0xffffff : 0x44ffcc;
          this.spawnParticleBurst(this._vec3B.copy(enemy.pos).add(new THREE.Vector3(0, 1.2, 0)), 2, telegraphColor);
        }

        if (enemy.windupTimer >= 0.72) {
          enemy.windupTimer = 0;
          enemy.rangedCooldown = enemy.type.startsWith('boss_') ? 3.0 : enemy.isElite ? 2.2 : 2.6;

          const shootOriginY = enemy.type === 'boss_dreadbat' ? 2.0 : enemy.type === 'boss_olm' ? 0.6 : 1.0;
          const spawnPos = enemy.pos.clone().add(new THREE.Vector3(0, shootOriginY, 0));
          const targetCenter = this._vec3A.set(this.playerPos.x, 0.5, this.playerPos.z);
          const shootDir = this._vec3B.copy(targetCenter).sub(spawnPos).normalize();

          const projType =
            enemy.type === 'skel_archer' ? 'bone_arrow' :
            enemy.type === 'skel_mage' || enemy.type === 'soul_frenzied' ? 'magic_bolt' :
            enemy.type === 'boss_dreadbat' ? 'sonic_screech' :
            enemy.type === 'boss_olm' ? 'water_torrent' : 'soul_orb';

          if (!enemy.isRanged && enemy.type !== 'boss_dreadbat') {
            this.damagePlayer(enemy.attack, enemy.type);
          } else if (goap.action === 'elite_volley') {
            sound.playSoulWail();
            for (let spread = -1; spread <= 1; spread++) {
              const angledDir = shootDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread * 0.24);
              this.spawnProjectile(spawnPos, angledDir, enemy.attack, false, projType);
            }
          } else {
            if (enemy.type === 'skel_archer') sound.playBite();
            else sound.playSoulWail();
            this.spawnProjectile(spawnPos, shootDir, enemy.attack, false, projType);
          }
        }
        continue;
      }

      // Movement Goal Calculation (Patrol / Search / Kite / A* Crowd-Penalized Chase + Context Steering)
      enemy.windupTimer = 0;
      let steerTargetX = this.playerPos.x;
      let steerTargetZ = this.playerPos.z;
      let moveSpeed = enemy.speed;

      if (goap.action === 'patrol') {
        moveSpeed = enemy.speed * 0.52;
        if (enemy.pos.distanceTo(enemy.patrolTarget) < 0.8) {
          enemy.patrolWaitTimer -= dt;
          if (enemy.patrolWaitTimer <= 0) {
            enemy.patrolWaitTimer = 1.0 + Math.random() * 1.4;
            const nextPatrol = resolveCircleWallCollision(
              enemy.patrolOrigin.x + (Math.random() - 0.5) * 6.5,
              enemy.patrolOrigin.z + (Math.random() - 0.5) * 6.5,
              enemy.radius,
              this.wallAABBs
            );
            enemy.patrolTarget.set(nextPatrol.x, 0, nextPatrol.z);
          }
          continue;
        }
        steerTargetX = enemy.patrolTarget.x;
        steerTargetZ = enemy.patrolTarget.z;
      } else if (goap.action === 'kite_retreat') {
        // Back away laterally from player while keeping room bounds safe
        const awayX = enemy.pos.x - this.playerPos.x;
        const awayZ = enemy.pos.z - this.playerPos.z;
        const len = Math.hypot(awayX, awayZ) || 1;
        steerTargetX = enemy.pos.x + (awayX / len) * 4.5;
        steerTargetZ = enemy.pos.z + (awayZ / len) * 4.5;
        moveSpeed = enemy.speed * 0.85;
      } else {
        // Chase or Investigate Last Known Position using A* with Crowd Occupancy Penalties
        const goalWorld = goap.action === 'investigate_last_known' ? enemy.lastKnownPos : this.playerPos;
        enemy.pathTimer -= dt;

        if (this.currentMaze && mazeTiles && enemy.pathTimer <= 0) {
          enemy.pathTimer = 0.25 + Math.random() * 0.1;
          const goalGrid = worldToMazeGrid(goalWorld.x, goalWorld.z, this.chamberWidth, this.chamberHeight, gridW, gridH);
          enemy.path = findPathWithCrowdPenalty(mazeTiles, eGrid, goalGrid, occupiedGrid, 4.5);
        }

        if (enemy.path.length > 0) {
          const nextNode = enemy.path[0];
          const wx = toWorldX(nextNode.gx);
          const wz = toWorldZ(nextNode.gy);
          if (Math.hypot(wx - enemy.pos.x, wz - enemy.pos.z) < 0.75 && enemy.path.length > 1) {
            enemy.path.shift();
          }
          const activeNode = enemy.path[0];
          steerTargetX = toWorldX(activeNode.gx);
          steerTargetZ = toWorldZ(activeNode.gy);
        } else {
          steerTargetX = goalWorld.x;
          steerTargetZ = goalWorld.z;
        }
      }

      // Context Steering: blend waypoint direction with lateral flank & sibling separation
      const siblings: { x: number; z: number }[] = [];
      for (const other of livingEnemyList) {
        if (other !== enemy) siblings.push({ x: other.pos.x, z: other.pos.z });
      }
      const steer = computeContextSteering(
        enemy.pos.x,
        enemy.pos.z,
        steerTargetX,
        steerTargetZ,
        this.wallAABBs,
        siblings,
        goap.action === 'flank_surround' ? enemy.flankOffset : 0,
        enemy.radius,
        2.5
      );

      const steppedPos = resolveCircleWallCollision(
        enemy.pos.x + steer.x * moveSpeed * dt,
        enemy.pos.z + steer.z * moveSpeed * dt,
        enemy.radius,
        this.wallAABBs
      );
      enemy.pos.x = THREE.MathUtils.clamp(steppedPos.x, -bound, bound);
      enemy.pos.z = THREE.MathUtils.clamp(steppedPos.z, -bound, bound);

      if (Math.abs(steer.x) > 0.01 || Math.abs(steer.z) > 0.01) {
        enemy.group.lookAt(enemy.pos.x + steer.x, enemy.pos.y, enemy.pos.z + steer.z);
      }
    }

    // 3. Acid Spit Projectile Interception (Dissolve incoming enemy ranged shots!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const ap = this.projectiles[i];
      if (!ap.isPlayer || ap.type !== 'acid') continue;

      for (let j = this.projectiles.length - 1; j >= 0; j--) {
        const ep = this.projectiles[j];
        if (ep.isPlayer) continue;

        if (ap.pos.distanceTo(ep.pos) <= 1.4) {
          sound.playAcidBlock();
          this.spawnParticleBurst(ep.pos, 16, 0x33ff44); // Acid sizzle
          this.spawnParticleBurst(ep.pos, 8, 0xffffff); // Steam puff
          this.callbacks.onCombatNotice?.('RANGED ATTACK DISSOLVED!', '#33ff44');
          this.scene.remove(ep.mesh);
          this.projectiles.splice(j, 1);
          ap.life = 0;
          break;
        }
      }
    }

    // 4. Update Projectiles & Check Destructible Webs / Runic Obelisks
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.pos.addScaledVector(p.velocity, dt);
      p.life -= dt;

      let hit = false;
      if (p.isPlayer) {
        // Acid dissolving spider webs
        if (p.type === 'acid') {
          for (const w of this.webs) {
            if (!w.data.isDestroyed && p.pos.distanceTo(new THREE.Vector3(w.data.x, 0, w.data.z)) <= w.data.radius) {
              damageWebWithAttack(w.data, 'acid');
              this.scene.remove(w.mesh);
              sound.playAcidSpit();
              this.spawnParticleBurst(w.mesh.position, 16, 0x33ff44);
              hit = true;
              break;
            }
          }
        }

        // Acid or Bone Missiles shatter necrotic rune crystals
        if (!hit) {
          for (const h of this.hazards) {
            if (
              !h.data.isDestroyed &&
              h.data.type === 'necrotic_rune' &&
              p.pos.distanceTo(new THREE.Vector3(h.data.x, p.pos.y, h.data.z)) <= 1.2
            ) {
              h.data.isDestroyed = true;
              this.scene.remove(h.group);
              this.spawnParticleBurst(new THREE.Vector3(h.data.x, 0.8, h.data.z), 16, 0xc084fc);
              this.callbacks.onCombatNotice?.('RUNIC OBELISK SHATTERED!', '#c084fc');
              hit = true;
              break;
            }
          }
        }

        // Damage enemies
        if (!hit) {
          for (const enemy of this.enemies) {
            if (enemy.isDead) continue;
            if (p.pos.distanceTo(enemy.pos) < enemy.radius + 0.9) {
              const staggerDmg = p.type === 'bone_missile' ? 40 : 25;
              this.damageEnemy(enemy, p.damage, undefined, staggerDmg);
              hit = true;
              break;
            }
          }
        }
      } else {
        // Enemy projectile hitting player:
        // Use horizontal distance on XZ plane and vertical height range
        const dx = p.pos.x - this.playerPos.x;
        const dz = p.pos.z - this.playerPos.z;
        const horizDistSq = dx * dx + dz * dz;
        const playerHitRadius = this.playerStats.activeForm === 'bone_mech' ? 1.3 : 0.85;

        // Player height extends from y = 0 to y = 1.8 (or 2.6 in mech form)
        if (horizDistSq <= playerHitRadius * playerHitRadius && p.pos.y >= -0.2 && p.pos.y <= 2.6) {
          this.damagePlayer(p.damage, undefined, p.type);
          hit = true;
        }
      }

      // Check if projectile hit any maze internal wall
      if (!hit) {
        for (const wall of this.wallColliders) {
          if (
            p.pos.x >= wall.min.x && p.pos.x <= wall.max.x &&
            p.pos.z >= wall.min.z && p.pos.z <= wall.max.z &&
            p.pos.y >= wall.min.y && p.pos.y <= wall.max.y
          ) {
            hit = true;
            this.spawnParticleBurst(p.pos, 4, 0x888888);
            break;
          }
        }
      }

      if (Math.abs(p.pos.x) > bound || Math.abs(p.pos.z) > bound || p.life <= 0 || hit) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 4. Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.mesh.position.addScaledVector(pt.velocity, dt);
      pt.velocity.y -= 9.8 * dt;
      pt.life -= dt;

      const scale = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.set(scale, scale, scale);

      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // 5. Check Nearby Corpses for Devour Prompt
    let canDevourNearby = false;
    let targetName = '';
    for (const c of this.corpses) {
      if (!c.devoured && c.pos.distanceTo(this.playerPos) <= 2.8) {
        canDevourNearby = true;
        targetName = c.name;
        break;
      }
    }
    this.callbacks.onPromptDevour(canDevourNearby, targetName);

    // 6. Check Nearby Chests
    let canOpenChestNearby = false;
    for (const ch of this.chests) {
      if (!ch.data.isOpened && this.playerPos.distanceTo(ch.group.position) <= 2.4) {
        canOpenChestNearby = true;
        break;
      }
    }
    this.callbacks.onPromptChest(canOpenChestNearby);

    // 7. Check Lore Pedestals
    for (const child of this.chamberGroup.children) {
      if (child.userData?.isLore && child.position.distanceTo(this.playerPos) < 2.0) {
        this.callbacks.onLoreDiscovered(child.userData.loreId);
        sound.playPickup();
        child.userData.isLore = false;
        const marker = this.loreMarkers.find(
          (m) => Math.abs(m.x - child.position.x) < 0.5 && Math.abs(m.z - child.position.z) < 0.5
        );
        if (marker) {
          marker.discovered = true;
          this.chamberHistory = recordChamberSnapshot(this.chamberHistory, this.buildChamberSnapshot());
        }
      }
    }

    // 8. Camera Follow with Smooth Exponential Damping & Trauma
    this.cameraTarget.lerp(this.playerPos, 1 - Math.exp(-8 * dt));
    const shake = this.cameraTrauma * this.cameraTrauma * 0.4;
    const shakeOffset = new THREE.Vector3(
      (Math.random() - 0.5) * shake,
      (Math.random() - 0.5) * shake,
      (Math.random() - 0.5) * shake
    );
    this.camera.position.set(
      this.cameraTarget.x,
      this.cameraTarget.y + 16,
      this.cameraTarget.z + 13
    ).add(shakeOffset);
    this.camera.lookAt(this.cameraTarget);

    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.5);
    }
  }

  private recordEncounter(enemyType: EnemyType) {
    if (!this.encounteredInRun.has(enemyType)) {
      this.encounteredInRun.add(enemyType);
      this.callbacks.onEnemyEncountered?.(enemyType);
    }
  }

  private buildChamberSnapshot(): ExploredChamberSnapshot {
    const maze = this.currentMaze!;
    const chests = this.chests.map((c) => {
      const g = worldToMazeGrid(c.data.x, c.data.z, this.chamberWidth, this.chamberHeight, maze.width, maze.height);
      return { gx: g.gx, gy: g.gy, opened: c.data.isOpened };
    });
    const lorePedestals = this.loreMarkers.map((l) => {
      const g = worldToMazeGrid(l.x, l.z, this.chamberWidth, this.chamberHeight, maze.width, maze.height);
      return { gx: g.gx, gy: g.gy, discovered: l.discovered };
    });

    const hazards = this.hazards.map((h) => {
      const g = worldToMazeGrid(h.data.x, h.data.z, this.chamberWidth, this.chamberHeight, maze.width, maze.height);
      return { gx: g.gx, gy: g.gy, type: h.data.type, isDestroyed: h.data.isDestroyed };
    });

    return {
      chamberNum: this.currentChamberNum,
      chamberType: this.currentChamberType,
      width: maze.width,
      height: maze.height,
      tiles: maze.tiles,
      explored: this.exploredGrid,
      entrance: maze.entrance,
      exit: maze.exit,
      isCleared: this.isChamberCleared,
      chests,
      lorePedestals,
      hazards,
    };
  }

  public getMinimapState(): MinimapLiveState | null {
    if (!this.currentMaze) return null;
    const playerGrid = worldToMazeGrid(
      this.playerPos.x,
      this.playerPos.z,
      this.chamberWidth,
      this.chamberHeight,
      this.currentMaze.width,
      this.currentMaze.height
    );

    const activeSnapshot = this.buildChamberSnapshot();
    const enemies = this.enemies
      .filter((e) => !e.isDead)
      .map((e) => {
        const g = worldToMazeGrid(
          e.pos.x,
          e.pos.z,
          this.chamberWidth,
          this.chamberHeight,
          this.currentMaze!.width,
          this.currentMaze!.height
        );
        return {
          gx: g.gx,
          gy: g.gy,
          isBoss: e.type.startsWith('boss_'),
          isElite: e.isElite,
          isStaggered: e.stagger.isStaggered,
        };
      });

    return {
      activeChamber: activeSnapshot,
      history: this.chamberHistory,
      playerGridX: playerGrid.gx,
      playerGridY: playerGrid.gy,
      playerFacing: this.playerFacing,
      enemies,
      revealCluesAndExit: this.unlockedTraits.includes('trait_ancestral_echo'),
    };
  }

  private renderScene(_dt: number) {
    this.renderer.render(this.scene, this.camera);
  }

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.dispose();
  }
}
