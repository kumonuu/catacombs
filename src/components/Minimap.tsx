import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ExploredChamberSnapshot,
  MinimapLiveState,
  TILE_FLOOR,
  TILE_WALL,
  TILE_WATER,
  getChamberExplorationPercent,
} from '../game/minimap.ts';

interface MinimapProps {
  getMinimapState: () => MinimapLiveState | null;
  currentChamber: number;
}

export const Minimap: React.FC<MinimapProps> = ({
  getMinimapState,
  currentChamber,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [viewedChamberNum, setViewedChamberNum] = useState<number>(currentChamber);
  const [explorationPct, setExplorationPct] = useState<number>(0);
  const [exploredChambersCount, setExploredChambersCount] = useState<number>(1);
  const [isCurrentChamberView, setIsCurrentChamberView] = useState<boolean>(true);

  // Follow player automatically into newly entered chambers
  useEffect(() => {
    setViewedChamberNum(currentChamber);
  }, [currentChamber]);

  // Toggle minimap via [M] hotkey
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'KeyM') {
        setIsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // High-efficiency direct canvas draw loop throttled to ~15fps (no 60Hz React state updates)
  useEffect(() => {
    if (isCollapsed) return;

    let rafId = 0;
    let lastDraw = 0;

    const drawMinimap = (now: number) => {
      rafId = requestAnimationFrame(drawMinimap);
      if (now - lastDraw < 66) return;
      lastDraw = now;

      const state = getMinimapState();
      const canvas = canvasRef.current;
      if (!state || !canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const snapshots = state.history.length > 0 ? state.history : [state.activeChamber];
      const activeIdx = snapshots.findIndex((s) => s.chamberNum === viewedChamberNum);
      const snapshot: ExploredChamberSnapshot =
        activeIdx >= 0 ? snapshots[activeIdx] : state.activeChamber;

      const viewingLive = snapshot.chamberNum === state.activeChamber.chamberNum;

      // Update lightweight header numbers only when discrete values actually change
      const pct = getChamberExplorationPercent(snapshot.tiles, snapshot.explored);
      setExplorationPct((prev) => (prev !== pct ? pct : prev));
      setExploredChambersCount((prev) => (prev !== snapshots.length ? snapshots.length : prev));
      setIsCurrentChamberView((prev) => (prev !== viewingLive ? viewingLive : prev));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssSize = canvas.clientWidth || 136;
      const targetPx = Math.round(cssSize * dpr);
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Clear background void
      ctx.fillStyle = '#08060c';
      ctx.fillRect(0, 0, cssSize, cssSize);

      const cellW = cssSize / snapshot.width;
      const cellH = cssSize / snapshot.height;

      // 1. Draw maze tiles (Fog-of-War masked)
      for (let gy = 0; gy < snapshot.height; gy++) {
        for (let gx = 0; gx < snapshot.width; gx++) {
          const isSeen = snapshot.explored[gy]?.[gx];
          if (!isSeen) continue;

          const tile = snapshot.tiles[gy][gx];
          if (tile === TILE_WALL) {
            ctx.fillStyle = '#3f354e';
          } else if (tile === TILE_WATER) {
            ctx.fillStyle = '#155e75';
          } else if (tile === TILE_FLOOR) {
            ctx.fillStyle = '#1b1624';
          }
          ctx.fillRect(
            gx * cellW,
            gy * cellH,
            Math.ceil(cellW),
            Math.ceil(cellH)
          );
        }
      }

      // 2. Exit Gate indicator (revealed if explored or if trait_ancestral_echo unlocked)
      const exitSeen = snapshot.explored[snapshot.exit.y]?.[snapshot.exit.x] || state.revealCluesAndExit;
      if (exitSeen) {
        ctx.fillStyle = snapshot.isCleared ? '#44ffcc' : '#ef4444';
        ctx.fillRect(
          (snapshot.exit.x - 0.6) * cellW,
          snapshot.exit.y * cellH * 0.4,
          cellW * 2.2,
          Math.max(3, cellH * 0.75)
        );
      }

      // 3. Chests (Amber squares on explored tiles)
      for (const chest of snapshot.chests) {
        if (!chest.opened && snapshot.explored[chest.gy]?.[chest.gx]) {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(
            chest.gx * cellW + cellW * 0.15,
            chest.gy * cellH + cellH * 0.15,
            Math.max(3, cellW * 0.7),
            Math.max(3, cellH * 0.7)
          );
        }
      }

      // 4. Lore Pedestals (Cyan diamonds when explored or trait_ancestral_echo active)
      for (const lore of snapshot.lorePedestals) {
        if (!lore.discovered && (snapshot.explored[lore.gy]?.[lore.gx] || state.revealCluesAndExit)) {
          const cx = (lore.gx + 0.5) * cellW;
          const cy = (lore.gy + 0.5) * cellH;
          const r = Math.max(2.5, cellW * 0.55);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy);
          ctx.lineTo(cx, cy + r);
          ctx.lineTo(cx - r, cy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 4b. Environmental Hazards (subtle dots on explored tiles)
      if (snapshot.hazards) {
        for (const hz of snapshot.hazards) {
          if (!hz.isDestroyed && snapshot.explored[hz.gy]?.[hz.gx]) {
            const hx = (hz.gx + 0.5) * cellW;
            const hy = (hz.gy + 0.5) * cellH;
            ctx.fillStyle = hz.type === 'acid_vent' ? '#4ade80' : hz.type === 'necrotic_rune' ? '#c084fc' : '#f87171';
            ctx.fillRect(hx - 1.5, hy - 1.5, 3, 3);
          }
        }
      }

      // 5. Enemies & Player (only shown when inspecting active live chamber)
      if (viewingLive) {
        for (const enemy of state.enemies) {
          const enemyVisible = enemy.isBoss || enemy.isElite || snapshot.explored[enemy.gy]?.[enemy.gx];
          if (!enemyVisible) continue;

          const ex = (enemy.gx + 0.5) * cellW;
          const ey = (enemy.gy + 0.5) * cellH;
          const radius = enemy.isBoss
            ? Math.max(3.6, cellW * 0.7)
            : enemy.isElite
            ? Math.max(3.0, cellW * 0.56)
            : Math.max(2.1, cellW * 0.42);

          if (enemy.isElite && !enemy.isStaggered) {
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(ex, ey, radius + 1.0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = enemy.isStaggered ? '#facc15' : '#ef4444';
          ctx.beginPath();
          ctx.arc(ex, ey, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Player Directional Marker
        const px = (state.playerGridX + 0.5) * cellW;
        const py = (state.playerGridY + 0.5) * cellH;
        const arrowSize = Math.max(4.5, cellW * 0.9);

        ctx.save();
        ctx.translate(px, py);
        // playerFacing = +PI/2 means West (-X), so canvas 2D CW angle is -playerFacing
        ctx.rotate(-state.playerFacing);

        ctx.fillStyle = '#44ffcc';
        ctx.strokeStyle = '#08060c';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -arrowSize);
        ctx.lineTo(arrowSize * 0.72, arrowSize * 0.75);
        ctx.lineTo(0, arrowSize * 0.35);
        ctx.lineTo(-arrowSize * 0.72, arrowSize * 0.75);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(drawMinimap);
    return () => cancelAnimationFrame(rafId);
  }, [getMinimapState, isCollapsed, viewedChamberNum]);

  const stepViewedChamber = (delta: number) => {
    const state = getMinimapState();
    const maxCh = state ? Math.max(currentChamber, state.history.length) : currentChamber;
    setViewedChamberNum((prev) => Math.max(1, Math.min(maxCh, prev + delta)));
  };

  return (
    <div
      data-testid="hud-minimap"
      className="flex flex-col items-end pointer-events-auto select-none"
    >
      <div className="bg-[#120e17]/90 border border-[#382f45] rounded-md p-1.5 shadow-lg">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-2 px-1 pb-1">
          <div className="flex items-center gap-1 text-[10px] font-mono-nums text-[#cfc2de]">
            {exploredChambersCount > 1 && !isCollapsed && (
              <button
                type="button"
                onClick={() => stepViewedChamber(-1)}
                disabled={viewedChamberNum <= 1}
                aria-label="Previous Explored Chamber"
                className="p-0.5 rounded hover:bg-[#241c30] disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
            )}
            <span className={isCurrentChamberView ? 'text-[#44ffcc] font-semibold' : 'text-[#f59e0b]'}>
              Ch.{viewedChamberNum}
            </span>
            {exploredChambersCount > 1 && !isCollapsed && (
              <button
                type="button"
                onClick={() => stepViewedChamber(1)}
                disabled={viewedChamberNum >= currentChamber}
                aria-label="Next Explored Chamber"
                className="p-0.5 rounded hover:bg-[#241c30] disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
            <span className="text-[#8e809e]">· {explorationPct}%</span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setIsCollapsed((prev) => !prev);
            }}
            aria-label={isCollapsed ? 'Show Mini-Map' : 'Hide Mini-Map'}
            title="Toggle Mini-Map [M]"
            className="p-0.5 rounded hover:bg-[#241c30] text-[#a89bb8] hover:text-[#44ffcc] cursor-pointer"
          >
            {isCollapsed ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Top-Down Map Canvas */}
        {!isCollapsed && (
          <div className="relative">
            <canvas
              ref={canvasRef}
              aria-label="Chamber Mini-Map"
              className="w-[104px] h-[104px] md:w-[136px] md:h-[136px] rounded border border-[#2b2236] block"
            />
            <div className="flex items-center justify-between text-[9px] font-mono-nums text-[#7c6f8a] px-0.5 pt-1">
              <span>N ↑</span>
              <span>
                <span className="text-[#44ffcc]">●</span> You · <span className="text-[#ef4444]">●</span> Foe
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
