import React, { useMemo, useState } from 'react';
import { X, Search, Skull, ShieldAlert, Crosshair, Flame } from 'lucide-react';
import {
  BESTIARY_ENTRIES,
  BestiaryCategory,
  BestiaryEntry,
  filterBestiaryEntries,
  getBestiaryProgress,
} from '../game/bestiary.ts';
import { EnemyType, StatusEffectType } from '../game/rules.ts';

interface BestiaryViewProps {
  encounteredIds: EnemyType[];
  killCounts: Record<string, number>;
}

const CATEGORY_TABS: { id: BestiaryCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'souls', label: 'Souls' },
  { id: 'arachnids', label: 'Arachnids' },
  { id: 'skeletons', label: 'Skeletons' },
  { id: 'bosses', label: 'Sovereigns' },
];

const CreatureSpecimenEmblem: React.FC<{
  entry: BestiaryEntry;
  discovered: boolean;
}> = ({ entry, discovered }) => {
  const stroke = discovered ? entry.accentColor : '#3e334d';
  const fill = discovered ? `${entry.accentColor}22` : '#14101a';

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="8" fill={fill} stroke={stroke} strokeWidth="1.5" />
      {entry.category === 'souls' && (
        <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M32 14 C22 14 18 24 20 34 C22 42 18 48 24 50 C28 51 30 46 32 50 C34 46 36 51 40 50 C46 48 42 42 44 34 C46 24 42 14 32 14 Z" />
          <circle cx="27" cy="27" r="2.2" fill={stroke} />
          <circle cx="37" cy="27" r="2.2" fill={stroke} />
        </g>
      )}
      {entry.category === 'arachnids' && (
        <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round">
          <ellipse cx="32" cy="34" rx="8" ry="10" fill={discovered ? `${entry.accentColor}33` : 'none'} />
          <circle cx="32" cy="21" r="4.5" />
          <path d="M24 28 L14 22 M23 34 L12 34 M24 40 L15 46" />
          <path d="M40 28 L50 22 M41 34 L52 34 M40 40 L49 46" />
        </g>
      )}
      {entry.category === 'skeletons' && (
        <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M22 28 C22 18 42 18 42 28 C42 34 38 38 38 42 L26 42 C26 38 22 34 22 28 Z" />
          <circle cx="27.5" cy="28" r="2.5" fill={stroke} />
          <circle cx="36.5" cy="28" r="2.5" fill={stroke} />
          <path d="M28 42 L28 48 M32 42 L32 48 M36 42 L36 48" />
        </g>
      )}
      {entry.category === 'bosses' && (
        <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M16 20 L24 26 L32 15 L40 26 L48 20 L45 38 C42 46 37 50 32 50 C27 50 22 46 19 38 Z" />
          <circle cx="26" cy="33" r="2.5" fill={stroke} />
          <circle cx="38" cy="33" r="2.5" fill={stroke} />
          <path d="M27 42 L32 45 L37 42" />
        </g>
      )}
    </svg>
  );
};

export const BestiaryView: React.FC<BestiaryViewProps> = ({
  encounteredIds,
  killCounts,
}) => {
  const [category, setCategory] = useState<BestiaryCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<EnemyType>(() => {
    const firstFound = BESTIARY_ENTRIES.find((e) => encounteredIds.includes(e.id));
    return firstFound ? firstFound.id : BESTIARY_ENTRIES[0].id;
  });

  const progress = useMemo(() => getBestiaryProgress(encounteredIds), [encounteredIds]);

  const filteredEntries = useMemo(
    () => filterBestiaryEntries(BESTIARY_ENTRIES, category, searchQuery),
    [category, searchQuery]
  );

  const selectedEntry = useMemo(
    () => BESTIARY_ENTRIES.find((e) => e.id === selectedId) || BESTIARY_ENTRIES[0],
    [selectedId]
  );

  const isSelectedDiscovered = encounteredIds.includes(selectedEntry.id);

  const formatAffliction = (aff: StatusEffectType) => {
    switch (aff) {
      case 'poison': return 'Poison (DoT)';
      case 'burn': return 'Burn (Rapid DoT)';
      case 'paralysis': return 'Paralysis (-60% Speed)';
      case 'sleep': return 'Sleep (Immobilize)';
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-3">
      {/* Progress & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#18131f] border border-[#2e2338] rounded-lg px-3.5 py-2.5">
        <div className="flex items-center gap-1 p-0.5 bg-[#100c15] rounded-md overflow-x-auto">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-2.5 py-1 text-xs font-title rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#2b1f3b] text-[#f5ebd7] border border-[#72598f]'
                    : 'text-[#9d8ea8] hover:text-[#f5ebd7] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-44">
            <Search className="w-3.5 h-3.5 text-[#7f718d] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter species..."
              aria-label="Filter bestiary species"
              className="w-full bg-[#100c15] border border-[#31253d] focus:border-[#8b6fa8] rounded-md pl-8 pr-2.5 py-1 text-xs text-[#e8dfcf] placeholder-[#6f627a] outline-none"
            />
          </div>
          <div className="text-xs font-mono-nums text-[#44ffcc] whitespace-nowrap shrink-0">
            {progress.discovered} / {progress.total} ({progress.percentage}%)
          </div>
        </div>
      </div>

      {/* Split View: Specimen Index + Dossier */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0 overflow-hidden">
        {/* Left List */}
        <div className="w-full md:w-5/12 overflow-y-auto space-y-1.5 pr-1 md:border-r border-[#261d30] max-h-52 md:max-h-none">
          {filteredEntries.length === 0 ? (
            <div className="p-4 text-center text-xs text-[#8a7d99]">
              No matching specimens in catalog.
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const discovered = encounteredIds.includes(entry.id);
              const isSelected = selectedEntry.id === entry.id;
              const kills = killCounts[entry.id] || 0;

              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-3 ${
                    isSelected
                      ? 'bg-[#271d33] border-[#8b6fa8]'
                      : 'bg-[#18131f] border-[#2c2236] hover:border-[#4b3a5c]'
                  }`}
                >
                  <CreatureSpecimenEmblem entry={entry} discovered={discovered} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title font-bold text-xs text-[#f5ebd7] truncate">
                        {discovered ? entry.name : 'Unobserved Specimen'}
                      </span>
                      <span className="text-[11px] font-mono-nums text-[#8f829c] shrink-0">
                        {discovered ? `Danger ${entry.dangerRating}/5` : 'Locked'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#9c8ea8] mt-0.5 truncate">
                      {discovered
                        ? `${entry.combatRole} · ${entry.habitats[0]}${kills > 0 ? ` · ${kills} Slain` : ''}`
                        : `Habitat: ${entry.habitats[0]}`}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Dossier */}
        <div className="w-full md:w-7/12 bg-[#18131f] border border-[#2e2338] rounded-lg p-5 overflow-y-auto flex flex-col justify-between">
          {isSelectedDiscovered ? (
            <div className="space-y-4">
              {/* Identity Header */}
              <div className="flex items-start gap-4 border-b border-[#2e2338] pb-4">
                <CreatureSpecimenEmblem entry={selectedEntry} discovered={true} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <h3 className="font-title text-lg font-bold text-[#f5ebd7]">
                      {selectedEntry.name}
                    </h3>
                    <span
                      className="text-xs font-mono-nums"
                      style={{ color: selectedEntry.accentColor }}
                    >
                      Danger {selectedEntry.dangerRating} / 5
                    </span>
                  </div>
                  <div className="text-xs text-[#a698b5] mt-0.5">
                    {selectedEntry.title} · {selectedEntry.combatRole} · Slain{' '}
                    <span className="font-mono-nums text-[#f5ebd7]">
                      {killCounts[selectedEntry.id] || 0}
                    </span>
                  </div>
                </div>
              </div>

              {/* Combat Metrics */}
              <div className="grid grid-cols-3 gap-2.5 bg-[#120e17] border border-[#2a2033] rounded-lg p-3 font-mono-nums">
                <div>
                  <div className="text-[11px] text-[#8b7e99]">Vitality</div>
                  <div className="text-sm font-bold text-[#fca5a5]">{selectedEntry.baseHp} HP</div>
                </div>
                <div className="border-x border-[#2a2033] px-3">
                  <div className="text-[11px] text-[#8b7e99]">Base Attack</div>
                  <div className="text-sm font-bold text-[#fdba74]">{selectedEntry.baseAttack} DMG</div>
                </div>
                <div className="pl-2">
                  <div className="text-[11px] text-[#8b7e99]">Stagger Limit</div>
                  <div className="text-sm font-bold text-[#fde047]">{selectedEntry.staggerThreshold}</div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="font-title text-xs uppercase tracking-wider text-[#9d8ea8] mb-1">
                  Field Notes
                </h4>
                <p className="text-xs md:text-sm text-[#ddd2e6] leading-relaxed">
                  {selectedEntry.description}
                </p>
              </div>

              {/* Tactical Breakdown */}
              <div className="space-y-2.5 pt-2 border-t border-[#2a2033]">
                <div className="flex items-start gap-2 text-xs">
                  <Crosshair className="w-4 h-4 text-[#44ffcc] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[#f5ebd7]">Counterplay: </span>
                    <span className="text-[#c5b8d1]">{selectedEntry.tactics}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-xs">
                  <ShieldAlert className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[#f5ebd7]">Afflictions: </span>
                    <span className="text-[#c5b8d1]">
                      {selectedEntry.afflictions.length > 0
                        ? selectedEntry.afflictions.map(formatAffliction).join(' · ')
                        : 'Direct physical or kinetic trauma only'}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-xs">
                  <Flame className="w-4 h-4 text-[#a78bfa] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[#f5ebd7]">Habitats & Salvage: </span>
                    <span className="text-[#c5b8d1]">
                      {selectedEntry.habitats.join(', ')} · Drops {selectedEntry.drops.join(', ')}
                    </span>
                  </div>
                </div>

                {selectedEntry.category !== 'bosses' && selectedEntry.id !== 'glowworm' && (
                  <div className="flex items-start gap-2 text-xs bg-[#1e1526] border border-[#52391c] rounded-md p-2.5">
                    <ShieldAlert className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-[#fbbf24]">Elite Variant Scaling: </span>
                      <span className="text-[#d6c9e0]">
                        As your power rises, crowned Elite specimens emerge at 1.4x scale with 1.85x vitality, telegraphed shockwave lunges or 3-way volleys, and guaranteed Tomb Iron salvage.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#857894]">
              <CreatureSpecimenEmblem entry={selectedEntry} discovered={false} />
              <div className="font-title text-sm uppercase tracking-wider text-[#cfc2de] mt-3 mb-1">
                Specimen Unencountered
              </div>
              <p className="text-xs max-w-xs leading-relaxed">
                Venture into <strong className="text-[#e8dfcf]">{selectedEntry.habitats[0]}</strong> and confront this {selectedEntry.combatRole.toLowerCase()} entity to record its anatomy and weaknesses.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface BestiaryModalProps {
  encounteredIds: EnemyType[];
  killCounts: Record<string, number>;
  onClose: () => void;
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({
  encounteredIds,
  killCounts,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-[#120e17] border-2 border-[#4b3c5e] rounded-xl max-w-4xl w-full p-6 shadow-2xl flex flex-col h-[85vh] text-[#e8dfcf]">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-[#31253d] pb-4 mb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#23192e] rounded-lg border border-[#523d6b]">
              <Skull className="w-6 h-6 text-[#44ffcc]" />
            </div>
            <div>
              <h2 className="font-title text-xl font-bold tracking-wider text-[#f5ebd7]">
                Catacombs Bestiary
              </h2>
              <p className="text-xs text-[#9d8ea8]">
                Anatomical dossiers of predators, restless souls, and chamber sovereigns encountered below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[#23192e] text-[#9d8ea8] hover:text-[#f5ebd7] cursor-pointer"
            aria-label="Close Bestiary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <BestiaryView encounteredIds={encounteredIds} killCounts={killCounts} />
      </div>
    </div>
  );
};
