/**
 * Catacombs - 3D Roguelite Dungeon Crawler
 * Main React Application Shell
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CatacombsEngine } from './game/threeScene.ts';
import { createInitialPlayer, PlayerStats, CraftingRecipe, craftRecipe, ActiveStatusEffect, EnemyType, PlaystyleArchetype } from './game/rules.ts';
import {
  INITIAL_ENCOUNTERED_ENEMIES,
  getBestiaryEntry,
  incrementEnemyKill,
  recordEnemyEncounter,
} from './game/bestiary.ts';
import { sound } from './game/audio.ts';
import { TitleScreen } from './components/TitleScreen.tsx';
import { GameHUD } from './components/GameHUD.tsx';
import { CraftingModal } from './components/CraftingModal.tsx';
import { LoreModal } from './components/LoreModal.tsx';
import { BestiaryModal } from './components/BestiaryModal.tsx';
import { MetaProgressionModal } from './components/MetaProgressionModal.tsx';
import { PauseModal, GameOverModal } from './components/StatusModals.tsx';

type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<CatacombsEngine | null>(null);

  // High-level state machine
  const [gameState, setGameState] = useState<GameState>('title');

  // Meta Progression & Save Data
  const [soulEssence, setSoulEssence] = useState<number>(() => {
    const saved = localStorage.getItem('catacombs_souls');
    return saved ? parseInt(saved, 10) : 10; // start with a small bonus
  });

  const [unlockedTraits, setUnlockedTraits] = useState<string[]>(() => {
    const saved = localStorage.getItem('catacombs_traits');
    return saved ? JSON.parse(saved) : [];
  });

  const [discoveredLore, setDiscoveredLore] = useState<string[]>(() => {
    const saved = localStorage.getItem('catacombs_lore');
    return saved ? JSON.parse(saved) : ['lore_mother_wing'];
  });

  const [encounteredEnemies, setEncounteredEnemies] = useState<EnemyType[]>(() => {
    const saved = localStorage.getItem('catacombs_bestiary');
    return saved ? JSON.parse(saved) : INITIAL_ENCOUNTERED_ENEMIES;
  });

  const [bestiaryKills, setBestiaryKills] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('catacombs_bestiary_kills');
    return saved ? JSON.parse(saved) : {};
  });

  // Active Run State
  const [playerStats, setPlayerStats] = useState<PlayerStats>(() => createInitialPlayer(unlockedTraits));
  const [currentChamber, setCurrentChamber] = useState<number>(1);
  const [chamberType, setChamberType] = useState<string>('standard');
  const [inventory, setInventory] = useState<Record<string, number>>({});
  const [canDevour, setCanDevour] = useState<boolean>(false);
  const [devourTargetName, setDevourTargetName] = useState<string>('');
  const [canOpenChest, setCanOpenChest] = useState<boolean>(false);
  const [isWebbed, setIsWebbed] = useState<boolean>(false);
  const [bossInfo, setBossInfo] = useState<{ name: string; hp: number; maxHp: number; stagger?: number; maxStagger?: number; isStaggered?: boolean } | null>(null);
  const [activeStatusEffects, setActiveStatusEffects] = useState<ActiveStatusEffect[]>([]);
  const [combatNotice, setCombatNotice] = useState<{ text: string; color?: string } | null>(null);
  const [threatInfo, setThreatInfo] = useState<{ power: number; playstyle: PlaystyleArchetype; eliteCount: number } | null>(null);

  // Modals
  const [showCrafting, setShowCrafting] = useState<boolean>(false);
  const [showLore, setShowLore] = useState<boolean>(false);
  const [showBestiary, setShowBestiary] = useState<boolean>(false);
  const [showMeta, setShowMeta] = useState<boolean>(false);
  const [gameOverMetrics, setGameOverMetrics] = useState({
    chambersCleared: 0,
    enemiesDevoured: 0,
    score: 0,
  });
  const [sessionSoulGain, setSessionSoulGain] = useState<number>(0);

  // Sync state machine attribute on body for accessibility and ultra mode verification
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Synchronize simulation pause state with engine
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.isPaused = gameState !== 'playing' || showCrafting || showLore || showBestiary || showMeta;
    }
  }, [gameState, showCrafting, showLore, showBestiary, showMeta]);

  // Handle Autostart URL parameter
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startGame();
    }
  }, []);

  // Save meta-progression to localStorage
  useEffect(() => {
    localStorage.setItem('catacombs_souls', soulEssence.toString());
  }, [soulEssence]);

  useEffect(() => {
    localStorage.setItem('catacombs_traits', JSON.stringify(unlockedTraits));
  }, [unlockedTraits]);

  useEffect(() => {
    localStorage.setItem('catacombs_lore', JSON.stringify(discoveredLore));
  }, [discoveredLore]);

  useEffect(() => {
    localStorage.setItem('catacombs_bestiary', JSON.stringify(encounteredEnemies));
  }, [encounteredEnemies]);

  useEffect(() => {
    localStorage.setItem('catacombs_bestiary_kills', JSON.stringify(bestiaryKills));
  }, [bestiaryKills]);

  // Clean initialization of 3D engine
  const startSimulation = useCallback(() => {
    if (!canvasMountRef.current) return;

    if (engineRef.current) {
      engineRef.current.dispose();
      engineRef.current = null;
    }

    // Clean container children if any
    while (canvasMountRef.current.firstChild) {
      canvasMountRef.current.removeChild(canvasMountRef.current.firstChild);
    }

    const initStats = createInitialPlayer(unlockedTraits);
    setPlayerStats(initStats);
    setInventory({});
    setSessionSoulGain(0);

    const engine = new CatacombsEngine(
      canvasMountRef.current,
      initStats,
      unlockedTraits,
      {
        onPlayerUpdate: (stats) => {
          setPlayerStats({ ...stats });
        },
        onEnemyDevoured: (_name, drops, soulGain) => {
          setSoulEssence((prev) => prev + soulGain);
          setSessionSoulGain((prev) => prev + soulGain);
          setInventory({ ...engine.inventory });
        },
        onLootPickup: (_item) => {
          setInventory({ ...engine.inventory });
        },
        onChamberCleared: (chamberNum) => {
          setCurrentChamber(chamberNum);
        },
        onChamberEnter: (chamberNum, type) => {
          setCurrentChamber(chamberNum);
          setChamberType(type);
        },
        onGameOver: (metrics) => {
          setGameOverMetrics(metrics);
          setGameState('gameover');
        },
        onLoreDiscovered: (loreId) => {
          setDiscoveredLore((prev) => (prev.includes(loreId) ? prev : [...prev, loreId]));
        },
        onPromptDevour: (can, name) => {
          setCanDevour(can);
          setDevourTargetName(name || '');
        },
        onPromptChest: (can) => {
          setCanOpenChest(can);
        },
        onPlayerWebbed: (webbed) => {
          setIsWebbed(webbed);
        },
        onBossUpdate: (boss) => {
          setBossInfo(boss);
        },
        onStatusUpdate: (effects) => {
          setActiveStatusEffects([...effects]);
        },
        onCombatNotice: (text, color) => {
          setCombatNotice({ text, color });
          setTimeout(() => setCombatNotice(null), 1800);
        },
        onEnemyEncountered: (enemyType) => {
          setEncounteredEnemies((prev) => {
            const res = recordEnemyEncounter(prev, enemyType);
            if (res.isNew) {
              const entry = getBestiaryEntry(enemyType);
              if (entry) {
                setCombatNotice({ text: `BESTIARY UPDATED: ${entry.name}`, color: '#44ffcc' });
                setTimeout(() => setCombatNotice(null), 2000);
              }
            }
            return res.updated;
          });
        },
        onEnemySlain: (enemyType) => {
          setBestiaryKills((prev) => incrementEnemyKill(prev, enemyType));
        },
        onThreatUpdate: (info) => {
          setThreatInfo(info);
        },
      }
    );

    engineRef.current = engine;
    setInventory({ ...engine.inventory });
  }, [unlockedTraits]);

  const startGame = useCallback(() => {
    setGameState('playing');
    sound.startAmbient();
    startSimulation();
  }, [startSimulation]);

  const pauseGame = useCallback(() => {
    if (gameState === 'playing') {
      setGameState('paused');
    }
  }, [gameState]);

  const resumeGame = useCallback(() => {
    if (gameState === 'paused') {
      setGameState('playing');
    }
  }, [gameState]);

  const restartRun = useCallback(() => {
    setShowCrafting(false);
    setGameState('playing');
    startSimulation();
  }, [startSimulation]);

  const exitToTitle = useCallback(() => {
    setShowCrafting(false);
    setShowLore(false);
    setShowBestiary(false);
    setShowMeta(false);
    setGameState('title');
    if (engineRef.current) {
      engineRef.current.dispose();
      engineRef.current = null;
    }
  }, []);

  // Keyboard shortcut listener for Crafting [C], Bestiary [B], Pause [Esc/P]
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (gameState === 'title') {
        if (e.code === 'Escape') {
          setShowLore(false);
          setShowBestiary(false);
          setShowMeta(false);
          return;
        }
        if ((e.code === 'Enter' || e.code === 'Space') && !showLore && !showBestiary && !showMeta) {
          startGame();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (showCrafting) {
          setShowCrafting(false);
        } else if (showBestiary) {
          setShowBestiary(false);
        } else if (showLore) {
          setShowLore(false);
        } else if (showMeta) {
          setShowMeta(false);
        } else if (gameState === 'playing') {
          pauseGame();
        } else if (gameState === 'paused') {
          resumeGame();
        }
      } else if (e.code === 'KeyC' && gameState === 'playing' && !(e.target instanceof HTMLInputElement)) {
        setShowCrafting((prev) => !prev);
      } else if (e.code === 'KeyB' && gameState === 'playing' && !(e.target instanceof HTMLInputElement)) {
        setShowBestiary((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [gameState, showCrafting, showLore, showBestiary, showMeta, startGame, pauseGame, resumeGame]);

  // Crafting Handler
  const handleCraft = (recipe: CraftingRecipe) => {
    if (!engineRef.current) return;

    const result = craftRecipe(engineRef.current.inventory, recipe);
    if (!result.success) return;

    engineRef.current.inventory = result.newInventory;
    setInventory({ ...result.newInventory });

    // Handle robot suit activation, passive gear, or consumable synthesis
    if (recipe.resultType === 'suit' && recipe.resultId === 'bone_mech') {
      engineRef.current.activateBoneMech(recipe.duration || 35);
      setPlayerStats({ ...engineRef.current.playerStats });
      setShowCrafting(false);
    } else if (recipe.resultType === 'passive' && recipe.resultId === 'bio_bulb') {
      sound.playPickup();
      engineRef.current.hasBioBulb = true;
      setShowCrafting(false);
    } else if (recipe.resultType === 'consumable' && recipe.resultId === 'marrow_mash') {
      sound.playDevourSound();
      engineRef.current.playerStats.hp = Math.min(
        engineRef.current.playerStats.maxHp,
        engineRef.current.playerStats.hp + 45
      );
      engineRef.current.playerStats.biomatter = Math.min(
        engineRef.current.playerStats.maxBiomatter,
        engineRef.current.playerStats.biomatter + 30
      );
      setPlayerStats({ ...engineRef.current.playerStats });
    }
  };

  const handleUnlockTrait = (traitId: string, cost: number) => {
    if (soulEssence >= cost && !unlockedTraits.includes(traitId)) {
      setSoulEssence((prev) => prev - cost);
      setUnlockedTraits((prev) => [...prev, traitId]);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050507]">
      {/* 3D WebGL Canvas Mount (isolated from React DOM re-renders) */}
      <div
        ref={canvasMountRef}
        data-testid="three-canvas"
        className="absolute inset-0 w-full h-full pointer-events-auto"
      />

      {/* Title Screen Overlay */}
      {gameState === 'title' && (
        <TitleScreen
          onStartGame={startGame}
          onOpenMeta={() => setShowMeta(true)}
          onOpenLore={() => setShowLore(true)}
          onOpenBestiary={() => setShowBestiary(true)}
          soulEssence={soulEssence}
        />
      )}

      {/* Active In-Game HUD */}
      {gameState === 'playing' && (
        <GameHUD
          playerStats={playerStats}
          currentChamber={currentChamber}
          chamberType={chamberType}
          soulEssence={soulEssence}
          inventory={inventory}
          canDevour={canDevour}
          devourTargetName={devourTargetName}
          canOpenChest={canOpenChest}
          isWebbed={isWebbed}
          bossInfo={bossInfo}
          statusEffects={activeStatusEffects}
          combatNotice={combatNotice}
          threatInfo={threatInfo}
          getMinimapState={() => engineRef.current?.getMinimapState() ?? null}
          onOpenCrafting={() => setShowCrafting(true)}
          onOpenBestiary={() => setShowBestiary(true)}
          onPause={pauseGame}
          onDevourClick={() => engineRef.current?.devourNearbyCorpse()}
          onOpenChestClick={() => engineRef.current?.openNearbyChest()}
          onAbilityClick={() => engineRef.current?.playerAbility()}
          onAttackClick={() => engineRef.current?.playerAttack()}
          onDashClick={() => engineRef.current?.playerDash()}
          onMoveDirection={(x, y) => {
            if (engineRef.current) {
              engineRef.current.virtualMove = { x, y };
            }
          }}
        />
      )}

      {/* Modals */}
      {showCrafting && (
        <CraftingModal
          inventory={inventory}
          onCraft={handleCraft}
          onClose={() => setShowCrafting(false)}
        />
      )}

      {showLore && (
        <LoreModal
          discoveredIds={discoveredLore}
          encounteredEnemies={encounteredEnemies}
          killCounts={bestiaryKills}
          onClose={() => setShowLore(false)}
        />
      )}

      {showBestiary && (
        <BestiaryModal
          encounteredIds={encounteredEnemies}
          killCounts={bestiaryKills}
          onClose={() => setShowBestiary(false)}
        />
      )}

      {showMeta && (
        <MetaProgressionModal
          soulEssence={soulEssence}
          unlockedTraits={unlockedTraits}
          onUnlockTrait={handleUnlockTrait}
          onClose={() => setShowMeta(false)}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          onResume={resumeGame}
          onRestart={restartRun}
          onExitToTitle={exitToTitle}
        />
      )}

      {gameState === 'gameover' && (
        <GameOverModal
          metrics={gameOverMetrics}
          soulEssenceGained={sessionSoulGain}
          onTryAgain={restartRun}
          onExitToTitle={exitToTitle}
        />
      )}
    </div>
  );
}
