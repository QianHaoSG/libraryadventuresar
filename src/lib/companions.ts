import { LIBRARIES } from "@/lib/profile";

export type CompanionKind = "owl" | "robot" | "dragon" | "fox" | "turtle" | "bookworm";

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
];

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
