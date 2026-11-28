import React from 'react';
import { Play, RotateCcw, Home, Skull, Trophy, Sparkles } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onExitToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
      <div className="bg-[#120e17] border-2 border-[#4b3c5e] rounded-xl max-w-sm w-full p-6 shadow-2xl text-[#e8dfcf] text-center">
        <h2 className="font-title text-2xl font-bold tracking-widest text-[#f5ebd7] uppercase mb-1">
          Suspended
        </h2>
        <p className="text-xs text-[#9d8ea8] mb-6">
          The shadows freeze in the subterranean chill.
        </p>

        <div className="space-y-3">
          <button
            onClick={onResume}
            className="w-full py-3 px-4 rounded-md bg-[#2d1f3b] hover:bg-[#3d2b50] border border-[#8b6fa8] hover:border-[#44ffcc] text-[#f5ebd7] font-title font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
          >
            <Play className="w-4 h-4 text-[#44ffcc]" />
            Resume Infiltration
          </button>

          <button
            onClick={onRestart}
            className="w-full py-2.5 px-4 rounded-md bg-[#18131f] hover:bg-[#251d2e] border border-[#362945] text-[#cfc2de] text-xs font-title tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#8b79a3]" />
            Restart Run
          </button>

          <button
            onClick={onExitToTitle}
            className="w-full py-2.5 px-4 rounded-md bg-[#18131f] hover:bg-[#251d2e] border border-[#362945] text-[#cfc2de] text-xs font-title tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#8b79a3]" />
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  metrics: {
    chambersCleared: number;
    enemiesDevoured: number;
    score: number;
  };
  soulEssenceGained: number;
  onTryAgain: () => void;
  onExitToTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  metrics,
  soulEssenceGained,
  onTryAgain,
  onExitToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90">
      <div className="bg-[#140e16] border-2 border-[#5a2a30] rounded-xl max-w-md w-full p-6 shadow-2xl text-[#e8dfcf] text-center">
        <div className="w-14 h-14 mx-auto mb-3 p-3 rounded-full bg-[#2a1317] border border-[#6b252c] flex items-center justify-center shadow-[0_0_15px_rgba(239,68,68,0.3)]">
          <Skull className="w-8 h-8 text-[#ef4444]" />
        </div>

        <h2 className="font-title text-2xl font-bold tracking-widest text-[#fca5a5] uppercase mb-1">
          Flesh Dissolved
        </h2>
        <p className="text-xs text-[#a89094] mb-6">
          Your physical form perished, but your soul essence lingers to fuel the next metamorphosis.
        </p>

        {/* Run Metrics */}
        <div className="grid grid-cols-3 gap-2 bg-[#1a121c] border border-[#362533] p-3 rounded-lg mb-6 font-mono-nums">
          <div className="text-center">
            <div className="text-[10px] text-[#8e7e94] uppercase tracking-wider">Chambers</div>
            <div className="text-lg font-bold text-[#f5ebd7]">{metrics.chambersCleared}</div>
          </div>
          <div className="text-center border-x border-[#362533]">
            <div className="text-[10px] text-[#8e7e94] uppercase tracking-wider">Devoured</div>
            <div className="text-lg font-bold text-[#f5ebd7]">{metrics.enemiesDevoured}</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-[#8e7e94] uppercase tracking-wider">Soul Essence</div>
            <div className="text-lg font-bold text-[#44ffcc]">+{soulEssenceGained}</div>
          </div>
        </div>

        <div className="space-y-3">
          <button
            data-start="true"
            onClick={onTryAgain}
            className="w-full py-3 px-4 rounded-md bg-[#3b1c23] hover:bg-[#4d242e] border-2 border-[#b91c1c] hover:border-[#ef4444] text-[#fee2e2] font-title font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
          >
            <RotateCcw className="w-4 h-4 text-[#ef4444]" />
            Re-Emerge from Egg (Try Again)
          </button>

          <button
            onClick={onExitToTitle}
            className="w-full py-2.5 px-4 rounded-md bg-[#18131f] hover:bg-[#251d2e] border border-[#362945] text-[#cfc2de] text-xs font-title tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#8b79a3]" />
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};
