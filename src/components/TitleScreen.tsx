import React from 'react';
import { Skull, Compass, BookOpen, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { sound } from '../game/audio.ts';

interface TitleScreenProps {
  onStartGame: () => void;
  onOpenMeta: () => void;
  onOpenLore: () => void;
  onOpenBestiary: () => void;
  soulEssence: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartGame,
  onOpenMeta,
  onOpenLore,
  onOpenBestiary,
  soulEssence,
}) => {
  const [muted, setMuted] = React.useState(sound.getMuted());

  const handleToggleMute = () => {
    const isNowMuted = sound.toggleMute();
    setMuted(isNowMuted);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-between p-6 bg-gradient-to-b from-[#0a080d]/90 via-[#060508]/95 to-[#030205] text-[#e8dfcf]">
      {/* Top Bar Utilities */}
      <div className="w-full max-w-5xl flex justify-between items-center pt-2">
        <div className="flex items-center gap-3 bg-[#16121c]/80 border border-[#3b3247]/60 px-3.5 py-1.5 rounded-md shadow-lg">
          <Sparkles className="w-4 h-4 text-[#44ffcc]" />
          <span className="text-xs uppercase tracking-wider text-[#a89bb8]">Soul Essence:</span>
          <span className="font-mono-nums font-bold text-sm text-[#44ffcc]">{soulEssence}</span>
        </div>

        <button
          onClick={handleToggleMute}
          aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          className="p-2.5 rounded-md bg-[#16121c]/80 border border-[#3b3247]/60 hover:border-[#8b79a3] transition-colors cursor-pointer text-[#cfc2de]"
        >
          {muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-[#44ffcc]" />}
        </button>
      </div>

      {/* Main Title Centerpiece */}
      <div className="flex flex-col items-center text-center max-w-2xl my-auto">
        {/* Inline SVG Gothic Crest */}
        <div className="w-20 h-20 mb-3 opacity-90 drop-shadow-[0_0_15px_rgba(68,255,204,0.25)]">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            <path
              d="M50 5 L85 25 L85 70 L50 95 L15 70 L15 25 Z"
              stroke="#8b79a3"
              strokeWidth="2.5"
              fill="#120e17"
            />
            <path
              d="M50 18 L73 32 L73 65 L50 82 L27 65 L27 32 Z"
              stroke="#44ffcc"
              strokeWidth="1.5"
              fill="none"
              opacity="0.8"
            />
            {/* Botfly Larva & Skull motif */}
            <circle cx="50" cy="42" r="14" fill="#2d2438" stroke="#8b79a3" strokeWidth="1.5" />
            <circle cx="45" cy="40" r="2.5" fill="#44ffcc" />
            <circle cx="55" cy="40" r="2.5" fill="#44ffcc" />
            <path d="M44 50 Q50 54 56 50" stroke="#8b79a3" strokeWidth="2" strokeLinecap="round" />
            {/* Parasitic fangs */}
            <path d="M46 51 L44 56" stroke="#e8dfcf" strokeWidth="2" strokeLinecap="round" />
            <path d="M54 51 L56 56" stroke="#e8dfcf" strokeWidth="2" strokeLinecap="round" />
            {/* Bone ribs */}
            <path d="M32 62 Q50 70 68 62" stroke="#68577d" strokeWidth="2" />
            <path d="M35 70 Q50 78 65 70" stroke="#68577d" strokeWidth="2" />
          </svg>
        </div>

        <h1 className="font-title text-5xl md:text-6xl font-black tracking-widest text-[#f5ebd7] uppercase drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
          CATACOMBS
        </h1>

        <p className="mt-2 text-sm md:text-base text-[#b8aabf] italic max-w-lg leading-relaxed">
          Hungry and alone in an abandoned labyrinth of damned souls.
          <br />
          Devour fallen predators, craft armor from ancient bones, and follow the scent of your lost parents.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col items-center gap-3 mt-8 w-full max-w-xl">
          <button
            data-start="true"
            onClick={onStartGame}
            className="w-full sm:w-auto sm:min-w-[260px] py-3 px-8 rounded-md bg-[#2d1f3b] hover:bg-[#3d2b50] border-2 border-[#8b6fa8] hover:border-[#44ffcc] text-[#f5ebd7] font-title font-bold text-base tracking-wider uppercase shadow-[0_0_20px_rgba(139,111,168,0.35)] transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer whitespace-nowrap shrink-0"
          >
            Enter Catacombs
          </button>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenMeta}
              className="py-2.5 px-4 rounded-md bg-[#16121c]/90 hover:bg-[#221c2c] border border-[#3b3247] hover:border-[#8b79a3] text-[#cfc2de] text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4 text-[#8b79a3]" />
              <span>Metamorphosis</span>
            </button>

            <button
              type="button"
              onClick={onOpenLore}
              className="py-2.5 px-4 rounded-md bg-[#16121c]/90 hover:bg-[#221c2c] border border-[#3b3247] hover:border-[#8b79a3] text-[#cfc2de] text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#8b79a3]" />
              <span>Chronicles</span>
            </button>

            <button
              type="button"
              onClick={onOpenBestiary}
              className="py-2.5 px-4 rounded-md bg-[#16121c]/90 hover:bg-[#221c2c] border border-[#3b3247] hover:border-[#8b79a3] text-[#cfc2de] text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Skull className="w-4 h-4 text-[#44ffcc]" />
              <span>Bestiary</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Safe Hint */}
      <div className="w-full max-w-3xl text-center text-xs text-[#8c7f99] pb-2 font-mono-nums">
        <span>WASD Move · LMB Attack · E Devour · Q Ability · Space Dash · C Crafting · B Bestiary · M Map · Esc Pause</span>
      </div>
    </div>
  );
};
