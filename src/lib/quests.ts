export type QuestReward = {
  xp: number;
  coins: number;
  friendship: number;
  reputation: number;
  guardian: number;
};

export type QuestDef = {
  id: string;
  title: string;
  detail: string;
  icon: "book" | "brain" | "sparkles" | "map";
  reward: QuestReward;
};

/** Today's quests. Reusable — future systems can generate these per library. */
export const DAILY_QUESTS: QuestDef[] = [
  {
    id: "dq-fantasy-book",
    title: "Read one Fantasy book",
    detail: "Find a fantasy tome on the shelves and read a chapter.",
    icon: "book",
    reward: { xp: 40, coins: 20, friendship: 10, reputation: 15, guardian: 15 },
  },
  {
    id: "dq-two-quizzes",
    title: "Complete two quizzes",
    detail: "Answer two Knowledge Challenges from scanned books.",
    icon: "brain",
    reward: { xp: 60, coins: 30, friendship: 15, reputation: 20, guardian: 20 },
  },
  {
    id: "dq-hidden-object",
    title: "Find one hidden AR object",
    detail: "Sweep the camera across the hall and claim a hidden node.",
    icon: "sparkles",
    reward: { xp: 35, coins: 25, friendship: 12, reputation: 12, guardian: 12 },
  },
  {
    id: "dq-visit-library",
    title: "Visit another library",
    detail: "Travel to a different branch to meet its companion.",
    icon: "map",
    reward: { xp: 80, coins: 40, friendship: 20, reputation: 10, guardian: 25 },
  },
];

export type DailyState = {
  date: string;
  done: string[];
  bonusClaimed: boolean;
};

const STORAGE_KEY = "libraries-adventure:quests:v1";

export const DAILY_BONUS = { xp: 25, coins: 50 };

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function loadDailyState(): DailyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyState;
      if (parsed?.date === today()) return parsed;
    }
  } catch {
    /* fall through */
  }
  return { date: today(), done: [], bonusClaimed: false };
}

export function saveDailyState(state: DailyState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}
