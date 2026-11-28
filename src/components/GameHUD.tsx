import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Hammer,
  Shield,
  Zap,
  Bot,
  Skull,
  Sparkles,
  Package,
  AlertTriangle,
} from 'lucide-react';
import { PlayerStats, ActiveStatusEffect, PlaystyleArchetype } from '../game/rules.ts';
import { MinimapLiveState } from '../game/minimap.ts';
import { sound } from '../game/audio.ts';
import { Minimap } from './Minimap.tsx';

interface GameHUDProps {
  playerStats: PlayerStats;
  currentChamber: number;
  chamberType: string;
  soulEssence: number;
  inventory: Record<string, number>;
  canDevour: boolean;
  devourTargetName?: string;
  canOpenChest?: boolean;
  isWebbed?: boolean;
  bossInfo?: { name: string; hp: number; maxHp: number; stagger?: number; maxStagger?: number; isStaggered?: boolean } | null;
  statusEffects?: ActiveStatusEffect[];
  combatNotice?: { text: string; color?: string } | null;
  threatInfo?: { power: number; playstyle: PlaystyleArchetype; eliteCount: number } | null;
  getMinimapState: () => MinimapLiveState | null;
  onOpenCrafting: () => void;
  onOpenBestiary: () => void;
  onPause: () => void;
  onDevourClick: () => void;
  onOpenChestClick?: () => void;
  onAbilityClick: () => void;
  onAttackClick: () => void;
  onDashClick: () => void;
  onMoveDirection?: (x: number, y: number) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  playerStats,
  currentChamber,
  chamberType,
  soulEssence,
  inventory,
  canDevour,
  devourTargetName,
  canOpenChest = false,
  isWebbed = false,
  bossInfo = null,
  statusEffects = [],
  combatNotice = null,
  threatInfo = null,
  getMinimapState,
  onOpenCrafting,
  onOpenBestiary,
  onPause,
  onDevourClick,
  onOpenChestClick,
  onAbilityClick,
  onAttackClick,
  onDashClick,
  onMoveDirection,
}) => {
  const [muted, setMuted] = useState(sound.getMuted());
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      setIsTouchDevice(true);
    }
  }, []);

  const toggleMute = () => {
    const next = sound.toggleMute();
    setMuted(next);
  };

  const hpPercent = Math.max(0, Math.min(100, (playerStats.hp / playerStats.maxHp) * 100));
  const bioPercent = Math.max(0, Math.min(100, (playerStats.biomatter / playerStats.maxBiomatter) * 100));
  const isBoneMech = playerStats.activeForm === 'bone_mech';

  const getChamberTitle = (type: string) => {
    switch (type) {
      case 'dark_abyss': return 'The Dark Abyss';
      case 'flooded_grotto': return 'Flooded Grotto';
      case 'fungal_bloom': return 'Fungal Bloom';
      case 'ossuary_maze': return 'Ossuary Labyrinth';
      case 'armory': return 'Forgotten Armory';
      case 'boss': return 'Sanctum of the Beast';
      default: return 'The Sunken Crypts';
    }
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 md:p-6 select-none">
      {/* Top Bar HUD */}
      <div className="flex justify-between items-start gap-2 w-full">
        {/* Left: Player Vitality & Biomatter */}
        <div className="flex flex-col gap-2 max-w-[164px] sm:max-w-xs md:max-w-sm pointer-events-auto">
          {/* Active Form Pill */}
          <div className="flex items-center gap-1 sm:gap-2">
            <div
              className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 rounded-md border text-[10px] sm:text-xs font-title uppercase tracking-wider whitespace-nowrap shrink-0 ${
                isBoneMech
                  ? 'bg-[#3b2a24] border-[#d48855] text-[#ffc896] shadow-[0_0_12px_rgba(212,136,85,0.4)]'
                  : 'bg-[#15121b]/90 border-[#382f45] text-[#b8aabf]'
              }`}
            >
              {isBoneMech ? <Bot className="w-3.5 h-3.5 text-[#ffaa44] shrink-0" /> : <Skull className="w-3.5 h-3.5 text-[#88ddbb] shrink-0" />}
              <span className="truncate max-w-[84px] sm:max-w-none">{isBoneMech ? `Exosuit (${Math.ceil(playerStats.formTimeLeft)}s)` : 'Botfly Larva'}</span>
            </div>
            <span className="text-[10px] sm:text-[11px] font-mono-nums text-[#8a7f96] whitespace-nowrap shrink-0">LVL {playerStats.level}</span>
          </div>

          {/* Health Bar (Segmented Vitality) */}
          <div className="bg-[#120e17]/90 border border-[#3b3147] rounded-md p-2 shadow-lg">
            <div className="flex justify-between items-center gap-2 text-[10px] sm:text-[11px] uppercase tracking-wider mb-1 font-mono-nums whitespace-nowrap">
              <span className="text-[#d88888] font-semibold">Vitality</span>
              <span className="text-[#f5ebd7]">{playerStats.hp} / {playerStats.maxHp}</span>
            </div>
            <div className="w-full h-3 bg-[#24171d] rounded overflow-hidden relative border border-[#4a2228]/60">
              <div
                className={`h-full transition-all duration-150 rounded-sm ${
                  isBoneMech ? 'bg-gradient-to-r from-[#d97736] to-[#f59e0b]' : 'bg-gradient-to-r from-[#b91c1c] to-[#ef4444]'
                }`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>

            {/* Biomatter Bar */}
            <div className="flex justify-between text-[10px] uppercase tracking-wider mt-2 mb-1 font-mono-nums">
              <span className="text-[#44ffcc] font-semibold">Biomatter</span>
              <span className="text-[#b8d9ce]">{playerStats.biomatter} / {playerStats.maxBiomatter}</span>
            </div>
            <div className="w-full h-2 bg-[#0c1f1a] rounded overflow-hidden relative border border-[#1b4338]/60">
              <div
                className="h-full bg-gradient-to-r from-[#059669] to-[#34d399] transition-all duration-150 rounded-sm"
                style={{ width: `${bioPercent}%` }}
              />
            </div>

            {/* Active Status Effect Afflictions */}
            {statusEffects && statusEffects.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {statusEffects.map((eff, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-title font-bold uppercase tracking-wider border shadow-md animate-pulse ${
                      eff.type === 'poison'
                        ? 'bg-[#0f2415] border-[#22c55e] text-[#86efac]'
                        : eff.type === 'burn'
                        ? 'bg-[#29130d] border-[#f97316] text-[#fdba74]'
                        : eff.type === 'paralysis'
                        ? 'bg-[#27230b] border-[#eab308] text-[#fef08a]'
                        : 'bg-[#1b152b] border-[#a855f7] text-[#d8b4fe]'
                    }`}
                  >
                    <span>{eff.type === 'poison' ? '🧪' : eff.type === 'burn' ? '🔥' : eff.type === 'paralysis' ? '⚡' : '💤'}</span>
                    <span>{eff.type}: {Math.ceil(eff.duration)}s</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Floating Combat Notice (e.g. Staggered, Acid Dissolved, Critical Hits) */}
        {combatNotice && (
          <div className="absolute top-24 left-1/2 -translate-x-1/2 pointer-events-none z-40 animate-bounce">
            <div
              className="px-4 py-1.5 rounded-lg border bg-[#0b0811]/95 text-xs font-title font-black uppercase tracking-widest shadow-2xl"
              style={{
                borderColor: combatNotice.color || '#44ffcc',
                color: combatNotice.color || '#44ffcc',
                boxShadow: `0 0 16px ${combatNotice.color || '#44ffcc'}66`,
              }}
            >
              {combatNotice.text}
            </div>
          </div>
        )}

        {/* Center: Boss Health Bar & Stagger Posture Bar (if active) */}
        {bossInfo && (
          <div className="max-w-md w-full mx-4 pointer-events-auto bg-[#1a0e14]/95 border-2 border-[#b91c1c] rounded-lg p-2.5 shadow-[0_0_20px_rgba(239,68,68,0.35)]">
            <div className="flex justify-between text-xs font-title font-bold text-[#fca5a5] uppercase mb-1">
              <span>{bossInfo.name}</span>
              <span className="font-mono-nums">{bossInfo.hp} / {bossInfo.maxHp}</span>
            </div>
            <div className="w-full h-3 bg-[#2b1015] rounded overflow-hidden border border-[#52121c] mb-1.5">
              <div
                className="h-full bg-gradient-to-r from-[#991b1b] to-[#dc2626] transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (bossInfo.hp / bossInfo.maxHp) * 100))}%` }}
              />
            </div>
            {/* Boss Posture / Stagger Meter */}
            {bossInfo.maxStagger && bossInfo.maxStagger > 0 && (
              <div>
                <div className="flex justify-between text-[10px] font-title text-[#fef08a] uppercase mb-0.5">
                  <span>{bossInfo.isStaggered ? '⚡ STAGGERED! (+50% CRIT)' : 'Posture / Stagger'}</span>
                  <span className="font-mono-nums">{Math.round(bossInfo.stagger || 0)} / {bossInfo.maxStagger}</span>
                </div>
                <div className="w-full h-1.5 bg-[#26200d] rounded overflow-hidden border border-[#6b5810]">
                  <div
                    className={`h-full transition-all duration-100 ${
                      bossInfo.isStaggered ? 'bg-gradient-to-r from-[#eab308] to-[#ffffff] animate-pulse' : 'bg-gradient-to-r from-[#ca8a04] to-[#facc15]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, ((bossInfo.stagger || 0) / bossInfo.maxStagger) * 100))}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Right: Chamber Status, Utility Controls & Top-Down Mini-Map */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="bg-[#15121b]/90 border border-[#382f45] px-2 sm:px-3 py-1.5 rounded-md flex items-center gap-1.5 sm:gap-2 shadow-lg">
              <Sparkles className="w-3.5 h-3.5 text-[#44ffcc]" />
              <span className="text-xs font-mono-nums font-bold text-[#44ffcc]">{soulEssence}</span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenBestiary();
              }}
              className="p-1.5 sm:p-2 rounded-md bg-[#15121b]/90 border border-[#382f45] hover:border-[#8b79a3] transition-colors cursor-pointer text-[#cfc2de]"
              aria-label="Open Bestiary [B]"
              title="Bestiary [B]"
            >
              <Skull className="w-4 h-4 text-[#44ffcc]" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleMute();
              }}
              className="p-1.5 sm:p-2 rounded-md bg-[#15121b]/90 border border-[#382f45] hover:border-[#8b79a3] transition-colors cursor-pointer text-[#cfc2de]"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-[#44ffcc]" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="p-1.5 sm:p-2 rounded-md bg-[#15121b]/90 border border-[#382f45] hover:border-[#8b79a3] transition-colors cursor-pointer text-[#cfc2de]"
              aria-label="Pause Game"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          <div className="text-right bg-[#15121b]/90 border border-[#382f45]/70 px-3 py-1 rounded-md">
            <div className="text-[10px] uppercase tracking-widest text-[#9588a3]">Chamber {currentChamber}</div>
            <div className="text-xs font-title font-bold text-[#e8dfcf] capitalize">
              {getChamberTitle(chamberType)}
            </div>
            {threatInfo && (
              <div className="text-[10px] font-mono-nums text-[#f59e0b] mt-0.5">
                {threatInfo.eliteCount > 0 ? `${threatInfo.eliteCount} Elite${threatInfo.eliteCount > 1 ? 's' : ''} · ` : ''}
                Threat {threatInfo.power.toFixed(1)}
              </div>
            )}
          </div>

          <Minimap getMinimapState={getMinimapState} currentChamber={currentChamber} />
        </div>
      </div>

      {/* Floating Alerts & Prompts */}
      <div className="flex flex-col items-center gap-2 mx-auto pointer-events-auto mb-3">
        {/* Webbed Alert */}
        {isWebbed && (
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3d2716]/90 border border-[#f59e0b] text-[#fde68a] text-xs font-title animate-pulse shadow-lg">
            <AlertTriangle className="w-4 h-4 text-[#f59e0b]" />
            <span>Trapped in Web! Speed -60% · Dissolve with Acid Spit [Q]</span>
          </div>
        )}

        {/* Devour Prompt */}
        {canDevour && (
          <div className="animate-bounce">
            <button
              onClick={onDevourClick}
              className="flex items-center gap-2.5 px-5 py-2.5 rounded-lg bg-[#2b1216] border-2 border-[#ef4444] text-[#fee2e2] shadow-[0_0_20px_rgba(239,68,68,0.5)] cursor-pointer hover:bg-[#3d1a20] transition-colors"
            >
              <Skull className="w-4 h-4 text-[#ef4444]" />
              <span className="font-title font-bold text-sm tracking-wider">
                [E] DEVOUR {devourTargetName?.toUpperCase() || 'PREY'} (+HP & Biomatter)
              </span>
            </button>
          </div>
        )}

        {/* Chest Open Prompt */}
        {canOpenChest && (
          <div className="animate-bounce">
            <button
              onClick={onOpenChestClick}
              className="flex items-center gap-2.5 px-5 py-2.5 rounded-lg bg-[#2b2212] border-2 border-[#f59e0b] text-[#fef3c7] shadow-[0_0_20px_rgba(245,158,11,0.5)] cursor-pointer hover:bg-[#3d3018] transition-colors"
            >
              <Package className="w-4 h-4 text-[#f59e0b]" />
              <span className="font-title font-bold text-sm tracking-wider">
                [E] OPEN SARCOPHAGUS CHEST
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Control Dock & Quick Inventory */}
      <div className="flex flex-col items-center gap-2.5 w-full max-w-2xl mx-auto pointer-events-auto">
        {/* Quick Inventory Strip */}
        <div className="flex items-center gap-2 bg-[#120e17]/95 border border-[#332840] px-3.5 py-1.5 rounded-md shadow-md text-xs font-mono-nums flex-wrap justify-center">
          <span className="text-[10px] text-[#8c7f99] uppercase font-bold mr-1 tracking-wider">Materials:</span>
          <span className="px-1.5 py-0.5 rounded bg-[#221a29] border border-[#3d2f47] text-[#e2d9cc]">
            Bones: <strong className="text-[#f5ebd7]">{inventory['bone_fragment'] || 0}</strong>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#221a29] border border-[#3d2f47] text-[#e2d9cc]">
            Gears: <strong className="text-[#f5ebd7]">{inventory['ancient_gear'] || 0}</strong>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#221a29] border border-[#3d2f47] text-[#e2d9cc]">
            Iron: <strong className="text-[#f5ebd7]">{inventory['tomb_iron'] || 0}</strong>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#221a29] border border-[#3d2f47] text-[#e2d9cc]">
            Silk: <strong className="text-[#f5ebd7]">{inventory['spider_silk'] || 0}</strong>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#172b25] border border-[#235745] text-[#44ffcc]">
            Ichor: <strong className="text-[#6ee7b7]">{inventory['soul_ichor'] || 0}</strong>
          </span>
        </div>

        {/* Action Controls Dock */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 md:gap-3 bg-[#15121b]/95 border border-[#3b3147] p-1.5 sm:p-2 rounded-lg shadow-xl w-full max-w-xl">
          <button
            type="button"
            onClick={onAttackClick}
            className="flex-1 min-w-0 py-2 px-2 sm:px-3 rounded bg-[#201929] hover:bg-[#2c223a] border border-[#4d3f5e] text-[11px] sm:text-xs font-title text-[#e8dfcf] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
            <span className="truncate">{isBoneMech ? 'Slam' : 'Bite'}</span>
            <span className="hidden sm:inline shrink-0">[LMB]</span>
          </button>

          <button
            type="button"
            onClick={onDashClick}
            className="flex-1 min-w-0 py-2 px-2 sm:px-3 rounded bg-[#201929] hover:bg-[#2c223a] border border-[#4d3f5e] text-[11px] sm:text-xs font-title text-[#e8dfcf] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5 text-[#44ffcc] shrink-0" />
            <span className="truncate">Dash</span>
            <span className="hidden sm:inline shrink-0">[Space]</span>
          </button>

          <button
            type="button"
            onClick={onAbilityClick}
            className="flex-1 min-w-0 py-2 px-2 sm:px-3 rounded bg-[#201929] hover:bg-[#2c223a] border border-[#4d3f5e] text-[11px] sm:text-xs font-title text-[#e8dfcf] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Bot className="w-3.5 h-3.5 text-[#ffaa44] shrink-0" />
            <span className="truncate">{isBoneMech ? 'Missiles' : 'Acid'}</span>
            <span className="hidden sm:inline shrink-0">[Q]</span>
          </button>

          <button
            type="button"
            onClick={onOpenCrafting}
            className="py-2 px-2.5 sm:px-4 rounded bg-[#312242] hover:bg-[#432e59] border-2 border-[#8b6fa8] hover:border-[#44ffcc] text-[11px] sm:text-xs font-title font-bold text-[#f5ebd7] flex items-center gap-1 cursor-pointer transition-colors shadow-md whitespace-nowrap shrink-0"
          >
            <Hammer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ffaa44] shrink-0" />
            <span>Craft</span>
            <span className="hidden sm:inline">[C]</span>
          </button>
        </div>
      </div>

      {/* Mobile Virtual D-Pad */}
      {isTouchDevice && onMoveDirection && (
        <div className="fixed bottom-24 left-4 z-40 pointer-events-auto flex flex-col items-center gap-1 bg-[#15121b]/80 p-2 rounded-xl border border-[#3b3147]/80 shadow-2xl">
          <button
            onTouchStart={() => onMoveDirection(0, -1)}
            onTouchEnd={() => onMoveDirection(0, 0)}
            className="w-11 h-11 rounded-lg bg-[#241a2e] active:bg-[#3d2752] border border-[#4d3a5e] text-[#f5ebd7] font-bold flex items-center justify-center text-sm"
          >
            ▲
          </button>
          <div className="flex gap-1">
            <button
              onTouchStart={() => onMoveDirection(-1, 0)}
              onTouchEnd={() => onMoveDirection(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#241a2e] active:bg-[#3d2752] border border-[#4d3a5e] text-[#f5ebd7] font-bold flex items-center justify-center text-sm"
            >
              ◀
            </button>
            <button
              onTouchStart={() => onMoveDirection(0, 1)}
              onTouchEnd={() => onMoveDirection(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#241a2e] active:bg-[#3d2752] border border-[#4d3a5e] text-[#f5ebd7] font-bold flex items-center justify-center text-sm"
            >
              ▼
            </button>
            <button
              onTouchStart={() => onMoveDirection(1, 0)}
              onTouchEnd={() => onMoveDirection(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#241a2e] active:bg-[#3d2752] border border-[#4d3a5e] text-[#f5ebd7] font-bold flex items-center justify-center text-sm"
            >
              ▶
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
