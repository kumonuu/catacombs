import React from 'react';
import { X, Sparkles, Compass, Check, Lock } from 'lucide-react';
import { META_TRAITS } from '../game/rules.ts';

interface MetaProgressionModalProps {
  soulEssence: number;
  unlockedTraits: string[];
  onUnlockTrait: (traitId: string, cost: number) => void;
  onClose: () => void;
}

export const MetaProgressionModal: React.FC<MetaProgressionModalProps> = ({
  soulEssence,
  unlockedTraits,
  onUnlockTrait,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-[#120e17] border-2 border-[#4b3c5e] rounded-xl max-w-2xl w-full p-6 shadow-2xl flex flex-col max-h-[85vh] text-[#e8dfcf]">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-[#31253d] pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#23192e] rounded-lg border border-[#523d6b]">
              <Compass className="w-6 h-6 text-[#44ffcc]" />
            </div>
            <div>
              <h2 className="font-title text-xl font-bold tracking-wider text-[#f5ebd7]">
                Metamorphic Lineage Shrine
              </h2>
              <p className="text-xs text-[#9d8ea8]">
                Infuse your larval genome with persistent soul memories to awaken new possibilities on future runs.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[#23192e] text-[#9d8ea8] hover:text-[#f5ebd7] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Currency Display */}
        <div className="flex justify-between items-center bg-[#18131f] border border-[#2e2338] rounded-lg p-3 mb-4">
          <span className="text-xs uppercase tracking-wider text-[#9f91ab]">Available Soul Essence:</span>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#44ffcc]" />
            <span className="font-mono-nums font-bold text-base text-[#44ffcc]">{soulEssence}</span>
          </div>
        </div>

        {/* Traits List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {META_TRAITS.map((trait) => {
            const isUnlocked = unlockedTraits.includes(trait.id);
            const canAfford = soulEssence >= trait.cost;

            return (
              <div
                key={trait.id}
                className={`p-4 rounded-lg border transition-all ${
                  isUnlocked
                    ? 'bg-[#182622] border-[#255e46]'
                    : 'bg-[#18131f] border-[#31253d]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-title font-bold text-sm text-[#f5ebd7]">
                        {trait.name}
                      </h3>
                      {isUnlocked && (
                        <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[#1f4a38] text-[#6ee7b7]">
                          <Check className="w-3 h-3" /> AWAKENED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#a99bb5] mt-1.5 leading-relaxed">
                      {trait.description}
                    </p>
                  </div>

                  {!isUnlocked ? (
                    <button
                      disabled={!canAfford}
                      onClick={() => onUnlockTrait(trait.id, trait.cost)}
                      className={`shrink-0 py-2 px-3.5 rounded-md font-title font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                        canAfford
                          ? 'bg-[#2b1f3b] hover:bg-[#3d2b54] border border-[#8b6fa8] text-[#f5ebd7] shadow-md'
                          : 'bg-[#201829] border border-[#362a42] text-[#6b5d78] cursor-not-allowed'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#44ffcc]" />
                      <span>{trait.cost} Essence</span>
                    </button>
                  ) : (
                    <div className="shrink-0 p-2 text-[#44ffcc]">
                      <Check className="w-5 h-5" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
