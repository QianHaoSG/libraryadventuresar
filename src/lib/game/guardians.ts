/**
 * Guardian Battle engine — quiz-driven battles, pure logic.
 */
import type { KnowledgeCard, KnowledgeDomain } from "@/lib/knowledgeCards";
import { LIBRARY_DEFS } from "@/lib/libraries";
import { isCorrect } from "./quiz";
import {
  buildGuardianQuiz,
  GUARDIAN_BATTLE_QUESTIONS,
  type toQuizQuestion,
} from "./guardianQuestions";
import { readSlot, writeSlot } from "./storage";

export type Guardian = {
  id: string;
  name: string;
  library: string;
  theme: string;
  maxHp: number;
  /** Domains the Guardian is weak against — matching cards deal bonus damage. */
  weakness: KnowledgeDomain;
  intro: string;
  defeatLine: string;
};

const WEAKNESS: KnowledgeDomain[] = [
  "History",
  "Technology",
  "Science",
  "Fantasy",
  "Nature",
  "Languages",
  "Business",
  "Arts",
];

export const GUARDIANS: Guardian[] = LIBRARY_DEFS.map((lib, i) => ({
  id: `guardian-${lib.id}`,
  name: lib.guardianName,
  library: lib.name,
  theme: lib.theme,
  maxHp: 400 + i * 60,
  weakness: WEAKNESS[i % WEAKNESS.length]!,
  intro: `${lib.guardianName} stirs within the ${lib.theme}. Answer well, Explorer.`,
  defeatLine: `${lib.guardianName} bows. The ${lib.theme} is open to you.`,
}));

/** Secret Questline Guardian — locked until "The Hidden Library" is complete. */
export const SECRET_GUARDIAN_ID = "guardian-hidden-library";

export const SECRET_GUARDIAN: Guardian = {
  id: SECRET_GUARDIAN_ID,
  name: "The Unwritten",
  library: "The Hidden Library",
  theme: "The room between the rooms",
  maxHp: 900,
  weakness: "Fantasy",
  intro: "You found the room between the rooms. Few do. Fewer are welcome.",
  defeatLine: "Then take the last card. Write what happens next yourself.",
};

/** Every guardian, including secret ones. GUARDIANS stays library-only. */
export const ALL_GUARDIANS: Guardian[] = [...GUARDIANS, SECRET_GUARDIAN];

export function guardianById(id: string): Guardian | null {
  return ALL_GUARDIANS.find((g) => g.id === id) ?? null;
}

export function guardianForLibrary(library: string): Guardian {
  return GUARDIANS.find((g) => g.library === library) ?? GUARDIANS[0]!;
}


/** Questions drawn from the Guardian question pool for each battle. */
export const BATTLE_QUESTIONS = GUARDIAN_BATTLE_QUESTIONS;
export const PLAYER_HP = 100;
export const MISS_DAMAGE = 25;

/**
 * Secret Questline trial: the SAME library guardian, temporarily stronger.
 * Never persisted, never registered — the returned object exists only for the
 * duration of one battle.
 */
export const SECRET_TRIAL = { hpMultiplier: 1.25, missDamage: 35 } as const;

export function secretTrialGuardian(guardian: Guardian): Guardian {
  return {
    ...guardian,
    maxHp: Math.round(guardian.maxHp * SECRET_TRIAL.hpMultiplier),
    intro: `${guardian.name} rises with a seam of light behind it. This is not the fight you remember.`,
  };
}

export type GuardianBattleQuestion = ReturnType<typeof toQuizQuestion>;

/** Feedback for the question just answered, shown before moving on. */
export type AnswerFeedback = {
  questionId: string;
  correct: boolean;
  explanation: string;
  chosen: string;
  answer: string;
};

export type BattleLogEntry = { id: string; text: string; kind: "hit" | "miss" | "info" };

export type BattleState = {
  guardian: Guardian;
  questions: GuardianBattleQuestion[];
  index: number;
  guardianHp: number;
  playerHp: number;
  /** Damage taken per wrong answer — raised during a Secret Quest trial. */
  missDamage: number;
  /** True only for Secret Questline trial encounters (no rewards). */
  secretTrial: boolean;
  deck: KnowledgeCard[];
  usedCardIds: string[];
  correct: number;
  log: BattleLogEntry[];
  feedback: AnswerFeedback | null;
  status: "active" | "won" | "lost";
};

export function startBattle(
  guardian: Guardian,
  deck: KnowledgeCard[],
  opts?: { secretTrial?: boolean },
): BattleState {
  const secretTrial = opts?.secretTrial ?? false;
  const active = secretTrial ? secretTrialGuardian(guardian) : guardian;
  return {
    guardian: active,
    // Randomised, unique subset of the Guardian's own domain question pool.
    questions: buildGuardianQuiz(active.id, active.weakness, BATTLE_QUESTIONS),
    index: 0,
    guardianHp: active.maxHp,
    playerHp: PLAYER_HP,
    missDamage: secretTrial ? SECRET_TRIAL.missDamage : MISS_DAMAGE,
    secretTrial,
    deck,
    usedCardIds: [],
    correct: 0,
    log: [{ id: "intro", text: active.intro, kind: "info" }],
    feedback: null,
    status: "active",
  };
}

/** Damage a card deals, including the genre/domain match bonus. */
export function cardDamage(card: KnowledgeCard, guardian: Guardian) {
  const matched = card.domain === guardian.weakness;
  const base = Math.round(card.knowledgePower / 3) + card.cardLevel * 5;
  return { damage: matched ? Math.round(base * 1.5) : base, matched };
}

export function answerQuestion(
  state: BattleState,
  card: KnowledgeCard,
  choiceIndex: number,
): BattleState {
  if (state.status !== "active") return state;
  const question = state.questions[state.index];
  if (!question) return state;

  const correct = isCorrect(question, choiceIndex);
  const { damage, matched } = cardDamage(card, state.guardian);
  const log: BattleLogEntry[] = [...state.log];

  let guardianHp = state.guardianHp;
  let playerHp = state.playerHp;

  if (correct) {
    guardianHp = Math.max(0, guardianHp - damage);
    log.push({
      id: `${question.id}-hit`,
      text: `${card.cardName} strikes for ${damage}${matched ? " (genre match!)" : ""}.`,
      kind: "hit",
    });
  } else {
    const miss = state.missDamage ?? MISS_DAMAGE;
    playerHp = Math.max(0, playerHp - miss);
    log.push({
      id: `${question.id}-miss`,
      text: `Wrong. ${question.explanation} You lose ${miss} resolve.`,
      kind: "miss",
    });
  }

  const index = state.index + 1;
  const outOfQuestions = index >= state.questions.length;
  const status: BattleState["status"] =
    guardianHp <= 0 ? "won" : playerHp <= 0 || outOfQuestions ? "lost" : "active";

  if (status === "won") log.push({ id: "win", text: state.guardian.defeatLine, kind: "info" });
  if (status === "lost")
    log.push({ id: "lose", text: "The Guardian holds. Strengthen your deck and return.", kind: "info" });

  const feedback: AnswerFeedback = {
    questionId: question.id,
    correct,
    explanation: question.explanation,
    chosen: question.choices[choiceIndex] ?? "",
    answer: question.choices[question.answerIndex] ?? "",
  };

  return {
    ...state,
    index,
    feedback,
    guardianHp,
    playerHp,
    correct: state.correct + (correct ? 1 : 0),
    usedCardIds: [...state.usedCardIds, card.cardId],
    log,
    status,
  };
}

export function battleRewards(state: BattleState) {
  if (state.status !== "won") return { xp: 10, coins: 5, reputation: 2 };
  return {
    xp: 60 + state.correct * 15,
    coins: 30 + state.correct * 8,
    reputation: 12 + state.correct * 2,
  };
}

/* ------------------------------ persistence ------------------------------ */

export type BattleRecord = { wins: number; losses: number; lastFought: string | null };
export type BattleStore = { byGuardian: Record<string, BattleRecord> };

export function loadBattleStore(): BattleStore {
  return readSlot<BattleStore>("battles", { byGuardian: {} });
}

export function saveBattleStore(store: BattleStore) {
  writeSlot("battles", store);
}

export function recordBattle(store: BattleStore, guardianId: string, won: boolean): BattleStore {
  const prev = store.byGuardian[guardianId] ?? { wins: 0, losses: 0, lastFought: null };
  return {
    byGuardian: {
      ...store.byGuardian,
      [guardianId]: {
        wins: prev.wins + (won ? 1 : 0),
        losses: prev.losses + (won ? 0 : 1),
        lastFought: new Date().toISOString(),
      },
    },
  };
}
