/**
 * Card description + knowledge insight resolution.
 *
 * Every Knowledge Card already ships a `lore` string. When a card has no lore
 * (older saves, generated pack cards, future imports) we build a description
 * from the card's own metadata — name, domain, genre, rarity, library — so no
 * two cards share the same generic sentence.
 *
 * Backwards compatible: `knowledgeInsight` is optional on KnowledgeCard.
 */
import type { KnowledgeCard, KnowledgeDomain } from "@/lib/knowledgeCards";

const DOMAIN_VOICE: Record<KnowledgeDomain, { subject: string; verb: string; closing: string }> = {
  Fantasy: {
    subject: "an old myth kept alive by readers",
    verb: "burns brighter in the hands of those who seek knowledge without fear",
    closing: "Legends only survive while someone still tells them.",
  },
  Science: {
    subject: "a record of patient observation",
    verb: "rewards anyone willing to test an idea instead of trusting it",
    closing: "Every answer here began as a careful question.",
  },
  History: {
    subject: "a chronicle of people, conflict and consequence",
    verb: "reminds the Explorer that today was shaped by choices made long ago",
    closing: "The past is evidence, not decoration.",
  },
  Technology: {
    subject: "a blueprint of systems and machines",
    verb: "turns raw information into something a person can actually use",
    closing: "Tools change faster than the ideas behind them.",
  },
  Nature: {
    subject: "a living balance held between countless small lives",
    verb: "teaches that nothing in an ecosystem stands alone",
    closing: "Care is a form of understanding.",
  },
  Business: {
    subject: "a ledger of trade, risk and human wanting",
    verb: "shows how value moves between people who never meet",
    closing: "Markets are stories people agree to believe.",
  },
  Biography: {
    subject: "one life recorded closely enough to learn from",
    verb: "proves that character is built in ordinary, repeated decisions",
    closing: "Someone lived every lesson in this card.",
  },
  Arts: {
    subject: "a work made to be felt before it is explained",
    verb: "keeps a feeling intact long after its maker is gone",
    closing: "Craft is thought made visible.",
  },
  Languages: {
    subject: "a bridge built out of words",
    verb: "carries meaning safely between two very different minds",
    closing: "Every language holds ideas the others lack.",
  },
};

const RARITY_TONE: Record<KnowledgeCard["rarity"], string> = {
  Common: "A familiar fragment of the shelves",
  Uncommon: "An uncommon find",
  Rare: "A rare fragment",
  Epic: "A storied relic",
  Legendary: "An ancient, guarded relic",
};

const DOMAIN_INSIGHT: Record<KnowledgeDomain, string> = {
  Fantasy:
    "Fantasy worlds use invented rules to examine real ones — most myths encode a culture's fears and values.",
  Science:
    "Science advances by falsification: a claim is only useful if an experiment could prove it wrong.",
  History:
    "Historians weigh primary sources — records made at the time — above later retellings.",
  Technology:
    "Modern computing rests on binary: every image, sound and page reduces to sequences of 0 and 1.",
  Nature:
    "Ecosystems depend on keystone species; removing one can collapse relationships across the whole web.",
  Business:
    "Compound growth means small, consistent gains outperform large, irregular ones over long periods.",
  Biography:
    "Biographies are interpretations — the same life reads differently depending on who selects the details.",
  Arts: "Composition guides attention: contrast, repetition and negative space decide what a viewer sees first.",
  Languages:
    "Roughly half of the world's 7,000 languages are endangered; each carries untranslatable concepts.",
};

const GENRE_INSIGHT: Record<string, string> = {
  Astronomy:
    "Stars are vast spheres of plasma that release energy by fusing hydrogen into helium in their cores.",
  Biology: "Every living cell carries DNA — a four-letter chemical code copied each time a cell divides.",
  Physics: "Energy is never created or destroyed, only transferred between forms — the first law of thermodynamics.",
  Mythology: "Flood myths appear independently across Mesopotamian, Hindu, Greek and Mesoamerican traditions.",
  Poetry: "Metre gives poetry its pulse — repeated stress patterns make lines easier to remember and recite.",
  Programming: "Most software bugs come from unhandled edge cases, not from wrong algorithms.",
  Robotics: "Robots sense, plan and act in a loop; feedback from sensors constantly corrects the plan.",
  Ecology: "Forests exchange nutrients through underground fungal networks linking tree to tree.",
  Economics: "Prices are information — they summarise scarcity and demand faster than any central plan.",
  Architecture: "The arch survives because it converts downward load into compression along its curve.",
  Ocean: "The ocean absorbs about a quarter of human carbon emissions, which slowly acidifies seawater.",
  "Guardian Relic": "Guardian relics are the pack's capstone — only one exists per library.",
};

/** Human description for a card: real lore first, otherwise a card-specific one. */
export function cardDescription(card: KnowledgeCard): string {
  const lore = card.lore?.trim();
  if (lore) return lore;

  const voice = DOMAIN_VOICE[card.domain];
  const tone = RARITY_TONE[card.rarity];
  return `${tone} — "${card.cardName}" is ${voice.subject}, drawn from ${card.genre.toLowerCase()} and kept at ${card.libraryOrigin}. It ${voice.verb}. ${voice.closing}`;
}

/** Optional learning note. Uses the card's own field when present. */
export function cardInsight(card: KnowledgeCard): string | null {
  const own = (card as KnowledgeCard & { knowledgeInsight?: string }).knowledgeInsight?.trim();
  if (own) return own;
  return GENRE_INSIGHT[card.genre] ?? DOMAIN_INSIGHT[card.domain] ?? null;
}

/* ------------------------------ progression ------------------------------ */

export const XP_PER_LEVEL = 100;
export const MAX_CARD_LEVEL = 5;

export type CardProgress = {
  level: number;
  xpIntoLevel: number;
  xpForLevel: number;
  percent: number;
  maxed: boolean;
};

/** Reads the existing cardLevel / experience fields — no new progression system. */
export function cardProgress(card: KnowledgeCard): CardProgress {
  const level = Math.max(1, card.cardLevel);
  const maxed = level >= MAX_CARD_LEVEL || card.collectionStatus === "maxed";
  const xpIntoLevel = maxed ? XP_PER_LEVEL : Math.max(0, card.experience % XP_PER_LEVEL);
  return {
    level,
    xpIntoLevel,
    xpForLevel: XP_PER_LEVEL,
    percent: Math.round((xpIntoLevel / XP_PER_LEVEL) * 100),
    maxed,
  };
}
