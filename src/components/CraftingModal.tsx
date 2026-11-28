import React from 'react';
import { X, Hammer, Bot, Droplet, Shield, Lightbulb, FlaskConical, Check } from 'lucide-react';
import { CRAFTING_RECIPES, canCraftRecipe, CraftingRecipe } from '../game/rules.ts';

interface CraftingModalProps {
  inventory: Record<string, number>;
  onCraft: (recipe: CraftingRecipe) => void;
  onClose: () => void;
}

export const CraftingModal: React.FC<CraftingModalProps> = ({
  inventory,
  onCraft,
  onClose,
}) => {
  const getItemName = (id: string): string => {
    switch (id) {
      case 'bone_fragment': return 'Bone Fragment';
      case 'ancient_gear': return 'Ancient Gear';
      case 'tomb_iron': return 'Tomb Iron';
      case 'spider_silk': return 'Spider Silk';
      case 'soul_ichor': return 'Soul Ichor';
      case 'chitin_plate': return 'Chitin Plate';
      case 'sinew': return 'Sinew';
      default: return id;
    }
  };

  const getRecipeIcon = (icon: string) => {
    switch (icon) {
      case 'robot': return <Bot className="w-6 h-6 text-[#ffaa44]" />;
      case 'droplet': return <Droplet className="w-6 h-6 text-[#34d399]" />;
      case 'shield': return <Shield className="w-6 h-6 text-[#38bdf8]" />;
      case 'lightbulb': return <Lightbulb className="w-6 h-6 text-[#facc15]" />;
      case 'flask': return <FlaskConical className="w-6 h-6 text-[#ec4899]" />;
      default: return <Hammer className="w-6 h-6 text-[#a855f7]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-[#120e17] border-2 border-[#4b3c5e] rounded-xl max-w-2xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh] text-[#e8dfcf]">
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-[#31253d] pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#23192e] rounded-lg border border-[#523d6b]">
              <Hammer className="w-6 h-6 text-[#ffaa44]" />
            </div>
            <div>
              <h2 className="font-title text-xl font-bold tracking-wider text-[#f5ebd7]">
                Ossuary Crafting Bench
              </h2>
              <p className="text-xs text-[#9d8ea8]">
                Combine collected bones, ancient gears, and soul ichor into inventive gear & robot suits.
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

        {/* Current Materials Inventory */}
        <div className="bg-[#18131f] border border-[#2e2338] rounded-lg p-3 mb-4">
          <div className="text-[11px] font-title uppercase tracking-widest text-[#a698b3] mb-2">
            Available Components:
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-mono-nums">
            <div className="bg-[#231a2b] px-2.5 py-1 rounded border border-[#3e304d]">
              Bones: <span className="text-[#44ffcc] font-bold">{inventory['bone_fragment'] || 0}</span>
            </div>
            <div className="bg-[#231a2b] px-2.5 py-1 rounded border border-[#3e304d]">
              Gears: <span className="text-[#44ffcc] font-bold">{inventory['ancient_gear'] || 0}</span>
            </div>
            <div className="bg-[#231a2b] px-2.5 py-1 rounded border border-[#3e304d]">
              Iron: <span className="text-[#44ffcc] font-bold">{inventory['tomb_iron'] || 0}</span>
            </div>
            <div className="bg-[#231a2b] px-2.5 py-1 rounded border border-[#3e304d]">
              Silk: <span className="text-[#44ffcc] font-bold">{inventory['spider_silk'] || 0}</span>
            </div>
            <div className="bg-[#1b2b24] px-2.5 py-1 rounded border border-[#2b5945]">
              Soul Ichor: <span className="text-[#6ee7b7] font-bold">{inventory['soul_ichor'] || 0}</span>
            </div>
          </div>
        </div>

        {/* Recipe Cards List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {CRAFTING_RECIPES.map((recipe) => {
            const canCraft = canCraftRecipe(inventory, recipe);
            const isSuit = recipe.resultType === 'suit';

            return (
              <div
                key={recipe.id}
                className={`p-4 rounded-lg border transition-all ${
                  isSuit
                    ? 'bg-gradient-to-r from-[#21161d] to-[#1a1322] border-[#8a5d3b]'
                    : 'bg-[#18131f] border-[#31253d]'
                } ${canCraft ? 'hover:border-[#6d5187]' : 'opacity-85'}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 bg-[#231a2b] rounded-lg border border-[#443354] shrink-0 mt-0.5">
                      {getRecipeIcon(recipe.icon)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-title font-bold text-sm text-[#f5ebd7]">
                          {recipe.name}
                        </h3>
                        {isSuit && (
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[#4d281a] border border-[#a85934] text-[#ffc896]">
                            ROBOT EXOSUIT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#a99bb5] mt-1 leading-relaxed">
                        {recipe.description}
                      </p>

                      {/* Ingredients List */}
                      <div className="flex flex-wrap gap-2 mt-3">
                        {recipe.ingredients.map((ing) => {
                          const have = inventory[ing.itemId] || 0;
                          const hasEnough = have >= ing.count;
                          return (
                            <span
                              key={ing.itemId}
                              className={`text-[11px] px-2 py-0.5 rounded border font-mono-nums ${
                                hasEnough
                                  ? 'bg-[#142920] border-[#255e46] text-[#6ee7b7]'
                                  : 'bg-[#29171a] border-[#5e252c] text-[#fca5a5]'
                              }`}
                            >
                              {getItemName(ing.itemId)}: {have}/{ing.count}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={!canCraft}
                    onClick={() => onCraft(recipe)}
                    className={`shrink-0 py-2.5 px-4 rounded-md font-title font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                      canCraft
                        ? 'bg-[#3d2752] hover:bg-[#53356f] border border-[#a177c9] text-[#f5ebd7] shadow-lg hover:shadow-[#8b5fc2]/30'
                        : 'bg-[#231a2b] border border-[#3a2c47] text-[#6b5d78] cursor-not-allowed'
                    }`}
                  >
                    Assemble
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
