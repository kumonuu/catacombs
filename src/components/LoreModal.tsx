import React, { useState } from 'react';
import { X, BookOpen, Feather, Shield, Scroll, Flame, Sparkles, Skull } from 'lucide-react';
import { LORE_ENTRIES, LoreEntry } from '../game/lore.ts';
import { EnemyType } from '../game/rules.ts';
import { BestiaryView } from './BestiaryModal.tsx';

interface LoreModalProps {
  discoveredIds: string[];
  encounteredEnemies?: EnemyType[];
  killCounts?: Record<string, number>;
  initialTab?: 'chronicles' | 'bestiary';
  onClose: () => void;
}

export const LoreModal: React.FC<LoreModalProps> = ({
  discoveredIds,
  encounteredEnemies = [],
  killCounts = {},
  initialTab = 'chronicles',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'chronicles' | 'bestiary'>(initialTab);
  const [selectedEntry, setSelectedEntry] = useState<LoreEntry>(LORE_ENTRIES[0]);

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'parents': return <span className="text-[11px] text-amber-300 font-mono-nums">Parent Scent</span>;
      case 'catacomb_history': return <span className="text-[11px] text-cyan-300 font-mono-nums">History</span>;
      case 'damned_souls': return <span className="text-[11px] text-purple-300 font-mono-nums">Damned Souls</span>;
      default: return <span className="text-[11px] text-emerald-300 font-mono-nums">Entomology</span>;
    }
  };

  const getIcon = (icon: string) => {
    switch (icon) {
      case 'feather': return <Feather className="w-4 h-4 text-amber-400" />;
      case 'shield': return <Shield className="w-4 h-4 text-cyan-400" />;
      case 'scroll': return <Scroll className="w-4 h-4 text-purple-400" />;
      case 'flame': return <Flame className="w-4 h-4 text-emerald-400" />;
      default: return <BookOpen className="w-4 h-4 text-[#e8dfcf]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-[#120e17] border-2 border-[#4b3c5e] rounded-xl max-w-4xl w-full p-6 shadow-2xl flex flex-col h-[85vh] text-[#e8dfcf]">
        {/* Header with Integrated Chronicles / Bestiary Switcher */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 border-b border-[#31253d] pb-4 mb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#23192e] rounded-lg border border-[#523d6b]">
              {activeTab === 'chronicles' ? (
                <BookOpen className="w-6 h-6 text-[#44ffcc]" />
              ) : (
                <Skull className="w-6 h-6 text-[#44ffcc]" />
              )}
            </div>
            <div>
              <h2 className="font-title text-xl font-bold tracking-wider text-[#f5ebd7]">
                {activeTab === 'chronicles' ? 'Chronicles of the Damned' : 'Catacombs Bestiary'}
              </h2>
              <p className="text-xs text-[#9d8ea8]">
                {activeTab === 'chronicles'
                  ? 'Story fragments, parental traces, and historical records salvaged from the subterranean maze.'
                  : 'Anatomical dossiers of predators, restless souls, and sovereigns encountered below.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <div className="flex items-center gap-1 p-1 bg-[#18131f] border border-[#31253d] rounded-lg" role="tablist" aria-label="Archive Sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'chronicles'}
                onClick={() => setActiveTab('chronicles')}
                className={`px-3 py-1.5 rounded-md text-xs font-title transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'chronicles'
                    ? 'bg-[#2b1f3b] text-[#f5ebd7] border border-[#8b6fa8]'
                    : 'text-[#9d8ea8] hover:text-[#f5ebd7] border border-transparent'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Chronicles</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bestiary'}
                onClick={() => setActiveTab('bestiary')}
                className={`px-3 py-1.5 rounded-md text-xs font-title transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'bestiary'
                    ? 'bg-[#2b1f3b] text-[#f5ebd7] border border-[#8b6fa8]'
                    : 'text-[#9d8ea8] hover:text-[#f5ebd7] border border-transparent'
                }`}
              >
                <Skull className="w-3.5 h-3.5" />
                <span>Bestiary</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-[#23192e] text-[#9d8ea8] hover:text-[#f5ebd7] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Active Tab Content */}
        {activeTab === 'bestiary' ? (
          <BestiaryView encounteredIds={encounteredEnemies} killCounts={killCounts} />
        ) : (
          <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0 overflow-hidden">
            {/* Left: Clues List */}
            <div className="w-full md:w-5/12 overflow-y-auto space-y-2 pr-1 md:border-r border-[#261d30]">
              {LORE_ENTRIES.map((entry) => {
                const isDiscovered = discoveredIds.includes(entry.id);
                const isSelected = selectedEntry.id === entry.id;

                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedEntry(entry)}
                    className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#291e36] border-[#8b6fa8]'
                        : 'bg-[#18131f] border-[#2e2338] hover:border-[#4d3a5e]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {getIcon(entry.icon)}
                        <span className="font-title font-bold text-xs text-[#f5ebd7] truncate">
                          {isDiscovered ? entry.title : 'Unrecovered Trace'}
                        </span>
                      </div>
                      {isDiscovered ? getCategoryLabel(entry.category) : (
                        <span className="text-[10px] text-gray-500 font-mono">Locked</span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#9588a3] mt-1.5 line-clamp-2">
                      {isDiscovered ? entry.snippet : 'Explore deeper into the catacombs to uncover this memory.'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right: Detailed Reading Panel */}
            <div className="w-full md:w-7/12 bg-[#18131f] border border-[#2e2338] rounded-lg p-5 overflow-y-auto flex flex-col justify-between">
              {discoveredIds.includes(selectedEntry.id) ? (
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <div>
                      <h3 className="font-title text-base font-bold text-[#f5ebd7]">
                        {selectedEntry.title}
                      </h3>
                      <div className="text-xs text-[#9d8ea8] italic mt-0.5">
                        Source: {selectedEntry.source}
                      </div>
                    </div>
                    {getCategoryLabel(selectedEntry.category)}
                  </div>

                  <div className="text-xs md:text-sm text-[#d4c8de] leading-relaxed whitespace-pre-line border-t border-[#31253d] pt-3 font-serif">
                    {selectedEntry.content}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#7a6f85]">
                  <Sparkles className="w-8 h-8 mb-2 opacity-40 text-[#44ffcc]" />
                  <div className="font-title text-sm uppercase tracking-wider mb-1">
                    Resonance Dormant
                  </div>
                  <p className="text-xs max-w-xs">
                    This narrative fragment has not yet been discovered. Search chambers with glowing runic pedestals.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
