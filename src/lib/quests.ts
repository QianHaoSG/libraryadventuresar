export type QuestReward = {
  xp: number;
  coins: number;
  friendship: number;
  reputation: number;
  guardian: number;
};

/** The real in-game actions that advance a daily quest. */
export type QuestProgressKind = "book-fantasy" | "quiz" | "hidden-object" | "travel";

export type QuestDef = {
  id: string;
  title: string;
  detail: string;
  icon: "book" | "brain" | "sparkles" | "map";
  /** What actually has to happen before the quest can be claimed. */
  requirement: { kind: QuestProgressKind; count: number };
  reward: QuestReward;
};

/** Today's quests. Reusable — future systems can generate these per library. */
export const DAILY_QUESTS: QuestDef[] = [
  {
    id: "dq-fantasy-book",
    title: "Read one Fantasy book",
    detail: "Find a fantasy tome on the shelves and read a chapter.",
    icon: "book",
    requirement: { kind: "book-fantasy", count: 1 },
    reward: { xp: 40, coins: 20, friendship: 10, reputation: 15, guardian: 15 },
  },
  {
    id: "dq-two-quizzes",
    title: "Complete two quizzes",
    detail: "Answer two Knowledge Challenges from scanned books.",
    icon: "brain",
    requirement: { kind: "quiz", count: 2 },
    reward: { xp: 60, coins: 30, friendship: 15, reputation: 20, guardian: 20 },
  },
  {
    id: "dq-hidden-object",
    title: "Find one hidden AR object",
    detail: "Sweep the camera across the hall and claim a hidden node.",
    icon: "sparkles",
    requirement: { kind: "hidden-object", count: 1 },
    reward: { xp: 35, coins: 25, friendship: 12, reputation: 12, guardian: 12 },
  },
  {
    id: "dq-visit-library",
    title: "Visit another library",
    detail: "Travel to a different branch to meet its companion.",
    icon: "map",
    requirement: { kind: "travel", count: 1 },
    reward: { xp: 80, coins: 40, friendship: 20, reputation: 10, guardian: 25 },
  },
];

export type DailyState = {
  date: string;
  /** Quests whose reward has already been granted. Authoritative claim state. */
  done: string[];
  bonusClaimed: boolean;
  /** Progress counters per requirement kind. */
  progress: Partial<Record<QuestProgressKind, number>>;
  /** Hidden AR nodes already claimed today — keeps their reward one-off. */
  hiddenNodes: string[];
  /** Libraries already counted for the travel quest today. */
  travelled: string[];
};

const STORAGE_KEY = "libraries-adventure:quests:v1";

export const DAILY_BONUS = { xp: 25, coins: 50 };

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function emptyDailyState(): DailyState {
  return {
    date: today(),
    done: [],
    bonusClaimed: false,
    progress: {},
    hiddenNodes: [],
    travelled: [],
  };
}

export function loadDailyState(): DailyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyState>;
      if (parsed?.date === today()) return { ...emptyDailyState(), ...parsed };
    }
  } catch {
    /* fall through */
  }
  return emptyDailyState();
}

export function saveDailyState(state: DailyState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

/* -------------------------- completion / claiming ------------------------- */

export function questProgress(state: DailyState, quest: QuestDef) {
  const value = Math.min(quest.requirement.count, state.progress[quest.requirement.kind] ?? 0);
  return { value, target: quest.requirement.count };
}

export function isQuestComplete(state: DailyState, quest: QuestDef) {
  const { value, target } = questProgress(state, quest);
  return value >= target;
}

export function isQuestClaimed(state: DailyState, quest: QuestDef) {
  return state.done.includes(quest.id);
}

/** Claimable = requirements satisfied AND not yet claimed. */
export function isQuestClaimable(state: DailyState, quest: QuestDef) {
  return isQuestComplete(state, quest) && !isQuestClaimed(state, quest);
}

/** Adds progress for a real in-game action. Never grants rewards by itself. */
export function addQuestProgress(
  state: DailyState,
  kind: QuestProgressKind,
  amount = 1,
): DailyState {
  if (amount <= 0) return state;
  return { ...state, progress: { ...state.progress, [kind]: (state.progress[kind] ?? 0) + amount } };
}

/** Records a hidden AR node once. Returns null when it was already claimed. */
export function claimHiddenNode(state: DailyState, nodeId: string): DailyState | null {
  if (state.hiddenNodes.includes(nodeId)) return null;
  const next = addQuestProgress(
    { ...state, hiddenNodes: [...state.hiddenNodes, nodeId] },
    "hidden-object",
  );
  return next;
}

/** Counts a library for the travel quest once per day. Null when already counted. */
export function recordTravel(state: DailyState, libraryId: string): DailyState | null {
  if (state.travelled.includes(libraryId)) return null;
  return addQuestProgress({ ...state, travelled: [...state.travelled, libraryId] }, "travel");
}

/** Marks a quest claimed. Returns null when it is not claimable — no reward. */
export function claimQuest(state: DailyState, quest: QuestDef): DailyState | null {
  if (!isQuestClaimable(state, quest)) return null;
  return { ...state, done: [...state.done, quest.id] };
}
