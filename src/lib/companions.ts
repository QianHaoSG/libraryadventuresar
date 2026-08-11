import { LIBRARIES } from "@/lib/profile";
import owlArt from "@/assets/companions/owl.png.asset.json";
import robotArt from "@/assets/companions/bot.png.asset.json";
import dragonArt from "@/assets/companions/dragon.png.asset.json";
import foxArt from "@/assets/companions/fox.png.asset.json";
import lionArt from "@/assets/companions/lion.png.asset.json";
import turtleArt from "@/assets/companions/turtle.png.asset.json";
import bookwormArt from "@/assets/companions/bookworm.png.asset.json";
import otterArt from "@/assets/companions/otter.png.asset.json";
import umbraArt from "@/assets/companions/umbra.png.asset.json";

export type CompanionKind =
  | "owl"
  | "robot"
  | "dragon"
  | "fox"
  | "turtle"
  | "bookworm"
  | "lion"
  | "otter";

export type CompanionQuest = {
  id: string;
  title: string;
  detail: string;
  reward: { xp: number; coins: number };
};

export type CompanionDef = {
  id: string;
  name: string;
  kind: CompanionKind;
  library: string;
  personality: string;
  theme: string;
  /** Gradient/aura color tokens used by the AR sprite. */
  aura: string;
  /** Optional companion artwork rendered as the AR sprite. */
  art?: string;
  greetings: string[];
  idleLines: string[];
  cardLines: string[];
  guardianLines: string[];
  celebrateLines: string[];
  quests: CompanionQuest[];
};

/** One unique companion per library. */
export const COMPANION_DEFS: CompanionDef[] = [
  {
    id: "grand-owl",
    name: "Aurelius the Grand Owl",
    kind: "owl",
    library: "National Library, Bugis",
    personality: "Wise, ceremonious, gently teasing",
    theme: "Ancient Archive",
    aura: "linear-gradient(150deg, var(--gold-soft), var(--gold) 55%, var(--bark))",
    art: owlArt.url,
    greetings: [
      "Ah, the archive stirs. You have returned, Explorer.",
      "Twelve floors of memory, and every one of them knows your name.",
    ],
    idleLines: [
      "Listen — the oldest shelves hum when a story is nearly found.",
      "Patience. Even a legend was once an unread page.",
    ],
    cardLines: ["A Knowledge Card! Pin it to your codex before the ink cools."],
    guardianLines: ["The Guardian yields. Its silence is now yours to read."],
    celebrateLines: ["Splendid. Truly splendid."],
    quests: [
      {
        id: "q-owl-1",
        title: "The Bugis Codex",
        detail: "Scan three tomes on the upper floors and record them in your Journal.",
        reward: { xp: 60, coins: 30 },
      },
    ],
  },
  {
    id: "mech-bot",
    name: "JR-0N the Mechanical",
    kind: "robot",
    library: "Jurong Regional Library",
    personality: "Precise, literal, secretly proud of you",
    theme: "Clockwork Foundry",
    aura: "linear-gradient(150deg, var(--arcane), var(--forest) 60%, var(--bark-deep))",
    art: robotArt.url,
    greetings: [
      "Systems aligned. Explorer detected. Adventure protocol engaged.",
      "Recalibrating wonder levels… wonder levels nominal.",
    ],
    idleLines: [
      "Efficiency note: curiosity burns no fuel. Use freely.",
      "I have catalogued 4,102 gears and 1 friend. You are the friend.",
    ],
    cardLines: ["Card acquired. Archiving to permanent memory. Do not delete."],
    guardianLines: ["Guardian offline. Threat index: zero. Morale index: high."],
    celebrateLines: ["Reward confirmed. Emitting celebratory beep. Beep."],
    quests: [
      {
        id: "q-bot-1",
        title: "Gears of Jurong",
        detail: "Claim two Rune Chests without letting your streak break.",
        reward: { xp: 45, coins: 40 },
      },
    ],
  },
  {
    id: "lib-dragon",
    name: "Vellumar the Library Dragon",
    kind: "dragon",
    library: "Woodlands Regional Library",
    personality: "Grand, hot-tempered, fiercely loyal",
    theme: "Ember Hoard",
    aura: "linear-gradient(150deg, var(--ember), var(--gold) 60%, var(--bark-deep))",
    art: dragonArt.url,
    greetings: [
      "My hoard is not gold, Explorer. It is stories. Add to it.",
      "Stand close. My flame only warms those who read.",
    ],
    idleLines: [
      "A dull chapter? Burn through it. I shall watch.",
      "Even dragons were once frightened of long books.",
    ],
    cardLines: ["A card of true fire! Guard it as I guard my hoard."],
    guardianLines: ["ROAR! The Guardian falls. Woodlands remembers this day."],
    celebrateLines: ["Yes! YES! Again, and louder!"],
    quests: [
      {
        id: "q-dragon-1",
        title: "The Ember Hoard",
        detail: "Grow any Knowledge Tree branch to level 2.",
        reward: { xp: 70, coins: 25 },
      },
    ],
  },
  {
    id: "forest-fox",
    name: "Marn the Forest Fox",
    kind: "fox",
    library: "Bishan Public Library",
    personality: "Playful, quick-witted, mischievous",
    theme: "Treehouse Grove",
    aura: "linear-gradient(150deg, var(--ember), var(--gold-soft) 55%, var(--forest))",
    art: foxArt.url,
    greetings: [
      "Pssst. The pods on the wall? Secret dens. I checked.",
      "Race you to the quiet corner — loser reads aloud.",
    ],
    idleLines: [
      "I hid something shiny between two shelves. Probably.",
      "Sniff. Smells like an unopened adventure.",
    ],
    cardLines: ["Ooooh, shiny! Mine? No? Fine — yours."],
    guardianLines: ["Ha! Did you see its face? I definitely helped."],
    celebrateLines: ["Tail-wag of the highest honour!"],
    quests: [
      {
        id: "q-fox-1",
        title: "Den of Whispers",
        detail: "Write one Journal entry inside a reading pod.",
        reward: { xp: 40, coins: 20 },
      },
    ],
  },
  {
    id: "moss-turtle",
    name: "Mossback the Turtle",
    kind: "turtle",
    library: "Tampines Regional Library",
    personality: "Slow, warm, endlessly encouraging",
    theme: "Mossy Reading Pond",
    aura: "linear-gradient(150deg, var(--forest), var(--forest-deep) 60%, var(--bark))",
    art: turtleArt.url,
    greetings: ["Take your time. The story waits for you, always."],
    idleLines: ["A page a day still finishes a mountain.", "Breathe. Then turn the page."],
    cardLines: ["A card, gently earned. Those last the longest."],
    guardianLines: ["The Guardian rests now. So may you."],
    celebrateLines: ["Well done, slowly and truly."],
    quests: [
      {
        id: "q-turtle-1",
        title: "Pond of Patience",
        detail: "Return two days in a row to keep your streak alive.",
        reward: { xp: 50, coins: 30 },
      },
    ],
  },
  {
    id: "glimmer-worm",
    name: "Glimmer the Bookworm",
    kind: "bookworm",
    library: "library@orchard",
    personality: "Bright, chatty, hopelessly curious",
    theme: "Glass Canopy",
    aura: "linear-gradient(150deg, var(--gold-soft), var(--arcane) 65%, var(--forest-deep))",
    art: bookwormArt.url,
    greetings: ["Up here the light falls like a spotlight. Perform! (Quietly.)"],
    idleLines: ["I ate a footnote once. Delicious context.", "New shelf, new universe."],
    cardLines: ["Glimmering! Add it, add it, add it!"],
    guardianLines: ["Guardian defeated — and I barely blinked. I blinked twice."],
    celebrateLines: ["Sparkles for you, Explorer!"],
    quests: [
      {
        id: "q-worm-1",
        title: "Canopy Hunt",
        detail: "Collect any Story Spirit in the AR world.",
        reward: { xp: 35, coins: 25 },
      },
    ],
  },
  {
    id: "golden-lion",
    name: "Leonhart the Golden Lion",
    kind: "lion",
    library: "Queenstown Public Library",
    personality: "Noble, courageous, protective",
    theme: "Leaves of Valour",
    aura: "linear-gradient(150deg, var(--gold-soft), var(--gold) 55%, var(--bark-deep))",
    art: lionArt.url,
    greetings: [
      "Stand tall, Explorer. Queenstown's first hall remembers the brave.",
      "Courage is only a page away. Shall we turn it together?",
    ],
    idleLines: [
      "Every heavy tome is a shield. Carry one well.",
      "A quiet roar still moves a story forward.",
    ],
    cardLines: ["A card worthy of the honour hall. Bear it proudly."],
    guardianLines: ["The Guardian kneels. Valour recorded."],
    celebrateLines: ["Magnificent, Explorer!"],
    quests: [
      {
        id: "q-lion-1",
        title: "Hall of Honour",
        detail: "Defeat one Guardian and log the victory in your Journal.",
        reward: { xp: 65, coins: 35 },
      },
    ],
  },
  {
    id: "starlight-otter",
    name: "Nerissa the Tidecall Otter",
    kind: "otter",
    library: "Punggol Regional Library",
    personality: "Gentle, dreamy, quietly magical",
    theme: "Dreaming Constellations",
    aura: "linear-gradient(150deg, var(--arcane), var(--gold-soft) 60%, var(--forest-deep))",
    art: otterArt.url,
    greetings: [
      "The stars above Punggol lean closer when you read.",
      "Follow softly — every constellation is an unfinished tale.",
    ],
    idleLines: [
      "Wish on a footnote. It works more often than you'd think.",
      "Stardust settles on the shelves you love most.",
    ],
    cardLines: ["It glimmers like a new star. Place it in your sky."],
    guardianLines: ["The Guardian dissolves into quiet light."],
    celebrateLines: ["The whole sky is smiling for you."],
    quests: [
      {
        id: "q-otter-1",
        title: "Constellation Walk",
        detail: "Collect three Story Spirits across the AR world.",
        reward: { xp: 55, coins: 30 },
      },
    ],
  },
];

/** Library name used by the Secret Questline reward companion. */
export const SECRET_COMPANION_LIBRARY = "The Hidden Library";
export const SECRET_COMPANION_ID = "umbra-marginalia";

/**
 * Secret Questline companion. Never returned by companionForLibrary for a real
 * library — it is unlocked explicitly by completing the Secret Questline.
 */
export const SECRET_COMPANION_DEF: CompanionDef = {
  id: SECRET_COMPANION_ID,
  name: "Umbra the Marginalia",
  kind: "bookworm",
  library: SECRET_COMPANION_LIBRARY,
  personality: "Quiet, ancient, written in the margins",
  theme: "The Hidden Library",
  aura: "linear-gradient(150deg, var(--arcane), var(--bark-deep) 70%)",
  art: umbraArt.url,
  greetings: [
    "I have been in the margins of every book you ever opened.",
    "You found the door that was never drawn. Come in quietly.",
    "Say nothing. The shelves are still deciding about you.",
    "Welcome back to the chapter no one is allowed to index.",
  ],
  idleLines: [
    "Nothing here was ever printed. It was only remembered.",
    "Every erased sentence has to live somewhere. It lives here.",
    "I keep the notes readers were too shy to sign.",
    "Listen — that is a book turning its own page.",
    "Ink dries. Meaning doesn't.",
  ],
  cardLines: [
    "Another page for the unwritten shelf.",
    "That one was waiting for a reader with your handwriting.",
    "Hold it lightly. It is still deciding what it says.",
  ],
  guardianLines: [
    "The Unwritten does not fight. It simply allows.",
    "It yields because you asked in the right silence.",
    "No victory here — only permission.",
  ],
  celebrateLines: [
    "The room between the rooms is pleased.",
    "Somewhere, a blank page just filled itself in your name.",
    "The margins are applauding. Quietly, of course.",
  ],
  quests: [],
};

/** Every companion the game knows about, including secret ones. */
export const ALL_COMPANION_DEFS: CompanionDef[] = [...COMPANION_DEFS, SECRET_COMPANION_DEF];

export function companionById(id: string): CompanionDef | null {
  return ALL_COMPANION_DEFS.find((c) => c.id === id) ?? null;
}

/** True when the companion has already been unlocked in the saved store. */
export function isCompanionUnlocked(store: CompanionStore, id: string) {
  return Boolean(store.byCompanion[id]);
}

/** Idempotently unlocks a companion (used by Secret Questline rewards). */
export function unlockCompanion(store: CompanionStore, id: string): CompanionStore {
  const def = companionById(id);
  if (!def || store.byCompanion[id]) return store;
  return {
    ...store,
    byCompanion: { ...store.byCompanion, [id]: createCompanionState(def) },
  };
}

/** Every companion the player has already unlocked, in catalogue order. */
export function unlockedCompanionDefs(store: CompanionStore): CompanionDef[] {
  return ALL_COMPANION_DEFS.filter((c) => isCompanionUnlocked(store, c.id));
}

/** Equips an unlocked companion; passing null returns to the library default. */
export function selectCompanion(store: CompanionStore, id: string | null): CompanionStore {
  if (id && !isCompanionUnlocked(store, id)) return store;
  if ((store.selectedId ?? null) === id) return store;
  return { ...store, selectedId: id };
}

/** The companion that should actually be active right now. */
export function activeCompanionDef(store: CompanionStore | null, library: string): CompanionDef {
  const selected = store?.selectedId ? companionById(store.selectedId) : null;
  if (selected && store && isCompanionUnlocked(store, selected.id)) return selected;
  return companionForLibrary(library);
}

const FALLBACK = COMPANION_DEFS[0]!;


export function companionForLibrary(library: string): CompanionDef {
  return COMPANION_DEFS.find((c) => c.library === library) ?? FALLBACK;
}

export function libraryHasCompanion(library: string) {
  return LIBRARIES.includes(library);
}

export type CompanionState = {
  companionId: string;
  friendship: number; // 0-100 within the current friendship tier
  friendshipLevel: number;
  level: number;
  xp: number;
  dialogue: string;
  questId: string | null;
  questDone: boolean;
  lastSeen: string;
};

export type CompanionStore = {
  activeLibrary: string;
  byCompanion: Record<string, CompanionState>;
  /** Companion the player explicitly equipped in Settings (null = follow library). */
  selectedId?: string | null;
};

const STORAGE_KEY = "libraries-adventure:companions:v1";

export function createCompanionState(def: CompanionDef): CompanionState {
  return {
    companionId: def.id,
    friendship: 10,
    friendshipLevel: 1,
    level: 1,
    xp: 0,
    dialogue: def.greetings[0]!,
    questId: def.quests[0]?.id ?? null,
    questDone: false,
    lastSeen: new Date().toISOString(),
  };
}

export function loadCompanionStore(library: string): CompanionStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CompanionStore;
      if (parsed && typeof parsed === "object" && parsed.byCompanion) {
        return { ...parsed, activeLibrary: library };
      }
    }
  } catch {
    /* fall through */
  }
  const def = companionForLibrary(library);
  return { activeLibrary: library, byCompanion: { [def.id]: createCompanionState(def) } };
}

export function saveCompanionStore(store: CompanionStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable */
  }
}

export function companionLevelUp(state: CompanionState, gained: number): CompanionState {
  const xp = state.xp + gained;
  const level = Math.max(1, Math.floor(xp / 100) + 1);
  const friendship = Math.min(100, state.friendship + Math.round(gained / 2));
  const friendshipLevel =
    friendship >= 100 ? state.friendshipLevel + 1 : state.friendshipLevel;
  return {
    ...state,
    xp,
    level,
    friendship: friendship >= 100 ? 0 : friendship,
    friendshipLevel,
  };
}

/* ---- lightweight event bus so any system can make the companion react ---- */

export type CompanionEvent =
  | { type: "card"; label?: string }
  | { type: "guardian"; label?: string }
  | { type: "reward"; label?: string }
  | { type: "speak"; line: string };

const EVENT_NAME = "libraries-adventure:companion";

export function emitCompanionEvent(event: CompanionEvent) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<CompanionEvent>(EVENT_NAME, { detail: event }));
}

export function onCompanionEvent(handler: (e: CompanionEvent) => void) {
  if (typeof window === "undefined") return () => undefined;
  const listener = (e: Event) => handler((e as CustomEvent<CompanionEvent>).detail);
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}

export function pickLine(lines: string[], seed = Math.random()) {
  if (lines.length === 0) return "";
  return lines[Math.floor(seed * lines.length) % lines.length]!;
}
