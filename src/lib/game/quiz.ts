/**
 * Quiz system — reusable question bank + runtime helpers.
 * Used by Guardian Battles today; reusable by Quests and Secret Quests later.
 */
import type { KnowledgeDomain } from "@/lib/knowledgeCards";

export type QuizQuestion = {
  id: string;
  domain: KnowledgeDomain;
  prompt: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  difficulty: 1 | 2 | 3;
};

export const QUESTION_BANK: QuizQuestion[] = [
  {
    id: "q-fan-1",
    domain: "Fantasy",
    prompt: "In classic storytelling, what is a 'quest narrative' built around?",
    choices: ["A journey toward a goal", "A single room", "A recipe", "A ledger"],
    answerIndex: 0,
    explanation: "Quest narratives follow a hero travelling toward a meaningful goal.",
    difficulty: 1,
  },
  {
    id: "q-fan-2",
    domain: "Fantasy",
    prompt: "Which term describes a made-up world with its own rules and history?",
    choices: ["Secondary world", "Footnote", "Index", "Errata"],
    answerIndex: 0,
    explanation: "Tolkien called invented settings 'secondary worlds'.",
    difficulty: 2,
  },
  {
    id: "q-sci-1",
    domain: "Science",
    prompt: "Energy cannot be created or destroyed. This is the law of…",
    choices: ["Conservation of energy", "Gravity", "Entropy reversal", "Refraction"],
    answerIndex: 0,
    explanation: "The first law of thermodynamics: energy is conserved.",
    difficulty: 1,
  },
  {
    id: "q-sci-2",
    domain: "Science",
    prompt: "Which unit measures heat energy?",
    choices: ["Joule", "Lumen", "Hertz", "Pascal"],
    answerIndex: 0,
    explanation: "The joule is the SI unit of energy, including heat.",
    difficulty: 2,
  },
  {
    id: "q-his-1",
    domain: "History",
    prompt: "A 'primary source' is best described as…",
    choices: [
      "A first-hand record from the time",
      "A modern textbook",
      "A book review",
      "An encyclopedia summary",
    ],
    answerIndex: 0,
    explanation: "Primary sources are created by witnesses or participants.",
    difficulty: 1,
  },
  {
    id: "q-his-2",
    domain: "History",
    prompt: "Singapore's National Library first opened its Stamford Road building in which decade?",
    choices: ["1960s", "1990s", "2010s", "1830s"],
    answerIndex: 0,
    explanation: "The much-loved red-brick Stamford Road library opened in 1960.",
    difficulty: 3,
  },
  {
    id: "q-tec-1",
    domain: "Technology",
    prompt: "What does an algorithm describe?",
    choices: ["A step-by-step procedure", "A type of screen", "A battery", "A font"],
    answerIndex: 0,
    explanation: "An algorithm is a finite sequence of well-defined steps.",
    difficulty: 1,
  },
  {
    id: "q-tec-2",
    domain: "Technology",
    prompt: "In libraries, what does an ISBN identify?",
    choices: ["A specific book edition", "A borrower", "A shelf", "A library branch"],
    answerIndex: 0,
    explanation: "The ISBN uniquely identifies a book edition.",
    difficulty: 2,
  },
  {
    id: "q-nat-1",
    domain: "Nature",
    prompt: "Photosynthesis converts light energy into…",
    choices: ["Chemical energy", "Sound", "Magnetism", "Static"],
    answerIndex: 0,
    explanation: "Plants store light energy as chemical energy in sugars.",
    difficulty: 1,
  },
  {
    id: "q-nat-2",
    domain: "Nature",
    prompt: "Which habitat is Singapore's Sungei Buloh best known for?",
    choices: ["Mangrove wetlands", "Alpine tundra", "Desert dunes", "Coral caves"],
    answerIndex: 0,
    explanation: "Sungei Buloh protects mangrove wetlands and migratory birds.",
    difficulty: 2,
  },
  {
    id: "q-bus-1",
    domain: "Business",
    prompt: "Revenue minus costs equals…",
    choices: ["Profit", "Equity", "Inventory", "Tax"],
    answerIndex: 0,
    explanation: "Profit is what remains after costs are subtracted from revenue.",
    difficulty: 1,
  },
  {
    id: "q-bio-1",
    domain: "Biography",
    prompt: "An autobiography is written by…",
    choices: ["The subject themselves", "A historian", "A publisher", "A librarian"],
    answerIndex: 0,
    explanation: "Auto- means self: the subject writes their own life story.",
    difficulty: 1,
  },
  {
    id: "q-art-1",
    domain: "Arts",
    prompt: "In music, 'tempo' refers to…",
    choices: ["Speed", "Loudness", "Pitch", "Colour"],
    answerIndex: 0,
    explanation: "Tempo is how fast or slow a piece is played.",
    difficulty: 1,
  },
  {
    id: "q-lan-1",
    domain: "Languages",
    prompt: "A word with the same spelling but different meanings is a…",
    choices: ["Homonym", "Synonym", "Acronym", "Antonym"],
    answerIndex: 0,
    explanation: "Homonyms share form but differ in meaning.",
    difficulty: 2,
  },
  {
    id: "q-lan-2",
    domain: "Languages",
    prompt: "Which of these is one of Singapore's four official languages?",
    choices: ["Tamil", "Latin", "Dutch", "Swahili"],
    answerIndex: 0,
    explanation: "English, Malay, Mandarin and Tamil are official languages.",
    difficulty: 1,
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/** Builds a quiz round, favouring the domains the player's deck covers. */
export function buildQuiz(count: number, preferredDomains: KnowledgeDomain[] = []): QuizQuestion[] {
  const preferred = shuffle(QUESTION_BANK.filter((q) => preferredDomains.includes(q.domain)));
  const rest = shuffle(QUESTION_BANK.filter((q) => !preferredDomains.includes(q.domain)));
  return [...preferred, ...rest].slice(0, count);
}

export function isCorrect(question: QuizQuestion, choiceIndex: number) {
  return question.answerIndex === choiceIndex;
}
