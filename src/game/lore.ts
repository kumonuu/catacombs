/**
 * Lore, story fragments, and journal entries discovered throughout the Catacombs.
 * Deepens the emotional journey of the botfly larva seeking its parents
 * amid the ruins of an ancient underground necropolis.
 */

export interface LoreEntry {
  id: string;
  title: string;
  source: string;
  category: 'parents' | 'catacomb_history' | 'damned_souls' | 'entomology';
  snippet: string;
  content: string;
  icon: string;
}

export const LORE_ENTRIES: LoreEntry[] = [
  {
    id: 'lore_mother_wing',
    title: 'Iridescent Wing Scale',
    source: 'Torn near Chamber I entrance',
    category: 'parents',
    snippet: 'A gossamer wing fragment glistening with familiar bioluminescent dust...',
    content: `You press your mouthparts against the delicate membrane. The scent is unmistakable: your mother.
She flew through these suffocation arches recently, heading deeper toward the Lower Ossuary.
Scattered claw marks on the stone suggest she was being hunted by the Crypt Sentinels. She dropped this intentionally to mark her trail for you.

"Hurry, little one. The heart of the labyrinth is awakening."`,
    icon: 'feather',
  },
  {
    id: 'lore_father_chitin',
    title: 'Carved Chitin Fragment',
    source: 'Etched into a skull pedestal',
    category: 'parents',
    snippet: 'A piece of blackened carapace carved with microscopic runic grooves...',
    content: `Your father was a master artisan of discarded bones.
Using his serrated mandibles, he carved this emergency message into his own shed molting plate:

"To my brood: do not despair in the dark. The humans abandoned this place centuries ago when their plague turned inward. Their bones retain psychic resonance. If you bind the ribcages and iron gears together, you can forge a carapace of immense power—an Ossature Exosuit. I left my blueprints in the Armory. I am searching for your mother near the Tomb of the Broodmother."`,
    icon: 'shield',
  },
  {
    id: 'lore_scholar_journal_1',
    title: 'The Entomologist’s Last Ledger',
    source: 'Beside a decayed leather satchel',
    category: 'catacomb_history',
    snippet: 'Notes from a frantic Victorian naturalist who descended into the maze...',
    content: `Day 47: The creatures inhabiting the catacombs are not merely insects; they are living alchemical crucibles.
The Dermatobia larvae—the botflies—feed upon the necrotic tissue of the damned souls here.
Curiously, they do not merely decompose flesh; they absorb the spiritual essence and memories of those they consume.
I witnessed a solitary larva latch onto a skeletal guardian. Within seconds, it had ingested the bone marrow and adopted a hardened crystalline sheen.
They are evolving at an impossible rate. If they reach the queen, nothing will stop them.`,
    icon: 'book',
  },
  {
    id: 'lore_damned_inquisition',
    title: 'The Inquisitor’s Tablet of Damnation',
    source: 'Chiseled into a blackened basalt altar',
    category: 'damned_souls',
    snippet: 'The decree sealing the labyrinth against the surface world...',
    content: `Let none unseal the iron gates of Saint Irene’s crypts.
Those buried below succumbed not to sickness of flesh, but hunger of the spirit.
Their restless phantoms now wander the corridors, bound to the stones until the end of days.
He who disturbs their rest shall have their marrow extracted by the creeping vermin of the deep.`,
    icon: 'scroll',
  },
  {
    id: 'lore_broodmother_warning',
    title: 'The Hive Queen’s Whispers',
    source: 'Silken cocoon cluster in the deep shafts',
    category: 'entomology',
    snippet: 'A faint telepathic resonance buzzing through the stone...',
    content: `Hundreds of eggs lie dormant in the upper crags, but without the elder parents, the brood cannot pupate.
You are the strongest of the clutch. With each enemy you devour, your biometric reserves swell.
When you are ready, the Chrysalis will accept you, and your true wings will unfold to illuminate the endless dark.`,
    icon: 'flame',
  },
];
