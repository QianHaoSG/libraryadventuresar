export type Rank = {
  title: string;
  minXp: number;
};

export const RANKS: Rank[] = [
  { title: "Page Novice", minXp: 0 },
  { title: "Scroll Seeker", minXp: 150 },
  { title: "Rune Reader", minXp: 400 },
  { title: "Lore Warden", minXp: 900 },
  { title: "Archive Knight", minXp: 1800 },
  { title: "Grand Librarian", minXp: 3200 },
];

export type CollectionCard = {
  id: string;
  name: string;
  rarity: "common" | "rare" | "epic" | "legendary";
  element: string;
  owned: boolean;
};

export type Achievement = {
  id: string;
  name: string;
  detail: string;
  unlocked: boolean;
};

export type KnowledgeNode = {
  id: string;
  name: string;
  branch: string;
  level: number;
  maxLevel: number;
};

export type PlayerProfile = {
  explorerName: string;
  rank: string;
  xp: number;
  coins: number;
  companion: string;
  currentLibrary: string;
  reputation: Record<string, number>;
  cards: CollectionCard[];
  achievements: Achievement[];
  streak: { count: number; lastPlayed: string };
  knowledgeTree: KnowledgeNode[];
  journal: { id: string; text: string; at: string }[];
  createdAt: string;
};

export const LIBRARIES = [
  "Bishan Public Library",
  "Jurong Regional Library",
  "Tampines Regional Library",
  "library@orchard",
  "Woodlands Regional Library",
  "National Library, Bugis",
  "Queenstown Public Library",
  "Punggol Regional Library",
];

export const COMPANIONS = [
  "Inkwing the Owl",
  "Emberpaw the Fox",
  "Glimmer the Bookworm",
  "Mossback the Turtle",
];

const NAME_A = ["Aria", "Bramble", "Cinder", "Dawn", "Elowen", "Fenrick", "Juniper", "Kestrel"];
const NAME_B = ["Quill", "Ember", "Thorn", "Lantern", "Vellum", "Sage", "Rune", "Pageheart"];

const STORAGE_KEY = "libraries-adventure:profile:v1";

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export function rankFor(xp: number): Rank {
  let current = RANKS[0]!;
  for (const r of RANKS) if (xp >= r.minXp) current = r;
  return current;
}

export function nextRank(xp: number): Rank | null {
  return RANKS.find((r) => r.minXp > xp) ?? null;
}

export function xpProgress(xp: number) {
  const cur = rankFor(xp);
  const nxt = nextRank(xp);
  if (!nxt) return { pct: 100, into: xp - cur.minXp, need: xp - cur.minXp };
  const into = xp - cur.minXp;
  const need = nxt.minXp - cur.minXp;
  return { pct: Math.min(100, Math.round((into / need) * 100)), into, need };
}

export function createProfile(): PlayerProfile {
  const xp = 40;
  return {
    explorerName: `${pick(NAME_A)} ${pick(NAME_B)}`,
    rank: rankFor(xp).title,
    xp,
    coins: 120,
    companion: pick(COMPANIONS),
    currentLibrary: pick(LIBRARIES),
    reputation: Object.fromEntries(LIBRARIES.map((l, i) => [l, i === 0 ? 15 : 0])),
    cards: [
      { id: "c1", name: "Lantern of First Pages", rarity: "common", element: "Light", owned: true },
      { id: "c2", name: "Whispering Index", rarity: "rare", element: "Wind", owned: true },
      { id: "c3", name: "Gilded Bookmark", rarity: "rare", element: "Gold", owned: false },
      { id: "c4", name: "Mossbound Atlas", rarity: "epic", element: "Earth", owned: false },
      { id: "c5", name: "Codex of Embers", rarity: "epic", element: "Fire", owned: false },
      { id: "c6", name: "Crown of the Archive", rarity: "legendary", element: "Arcane", owned: false },
    ],
    achievements: [
      { id: "a1", name: "First Step", detail: "Open the AR world", unlocked: true },
      { id: "a2", name: "Card Hunter", detail: "Collect 3 cards", unlocked: false },
      { id: "a3", name: "Reputable", detail: "Reach 50 reputation anywhere", unlocked: false },
      { id: "a4", name: "Week of Lore", detail: "7 day streak", unlocked: false },
      { id: "a5", name: "Tree Tender", detail: "Grow a knowledge branch to level 3", unlocked: false },
    ],
    streak: { count: 1, lastPlayed: new Date().toISOString().slice(0, 10) },
    knowledgeTree: [
      { id: "k1", name: "Mythology", branch: "Lore", level: 1, maxLevel: 5 },
      { id: "k2", name: "Science", branch: "Discovery", level: 0, maxLevel: 5 },
      { id: "k3", name: "History", branch: "Lore", level: 0, maxLevel: 5 },
      { id: "k4", name: "Poetry", branch: "Spirit", level: 0, maxLevel: 5 },
    ],
    journal: [
      {
        id: "j1",
        text: "The gate shimmered open. Shelves became towers, and the quiet hummed with magic.",
        at: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProfile;
      return applyStreak(parsed);
    }
  } catch {
    /* fall through to fresh profile */
  }
  const fresh = createProfile();
  saveProfile(fresh);
  return fresh;
}

export function saveProfile(profile: PlayerProfile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    /* storage unavailable */
  }
}

export function clearProfile() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

function applyStreak(p: PlayerProfile): PlayerProfile {
  const today = new Date().toISOString().slice(0, 10);
  if (p.streak?.lastPlayed === today) return p;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const count = p.streak?.lastPlayed === yesterday ? (p.streak.count ?? 0) + 1 : 1;
  return { ...p, streak: { count, lastPlayed: today } };
}
