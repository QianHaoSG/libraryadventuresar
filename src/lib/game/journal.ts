/**
 * Explorer Journal — an adventure diary of automatically generated entries.
 * Timeline-shaped and reusable: any system can push an entry.
 */
import { readSlot, writeSlot } from "./storage";

export type JournalSection =
  | "discoveries"
  | "books"
  | "challenges"
  | "battles"
  | "companion"
  | "secrets"
  | "achievements";

export const JOURNAL_SECTIONS: { id: JournalSection; label: string; blurb: string }[] = [
  { id: "discoveries", label: "Library Discoveries", blurb: "Halls you have stepped into." },
  { id: "books", label: "Books Read", blurb: "Every tome scanned on the road." },
  { id: "challenges", label: "Knowledge Challenges", blurb: "Riddles answered and lessons kept." },
  { id: "battles", label: "Guardian Battles", blurb: "Duels beneath the reading lamps." },
  { id: "companion", label: "Companion Memories", blurb: "Quiet moments with your bonded friend." },
  { id: "secrets", label: "Secret Clues", blurb: "Fragments that do not yet make sense." },
  { id: "achievements", label: "Achievements", blurb: "Milestones written in gold." },
];

export type JournalEntry = {
  id: string;
  section: JournalSection;
  title: string;
  text: string;
  at: string;
  library?: string;
  /** Stable key used to avoid writing the same milestone twice. */
  dedupeKey?: string;
};

export type JournalStore = { entries: JournalEntry[] };

export const JOURNAL_LIMIT = 300;

export function loadJournal(): JournalStore {
  const store = readSlot<JournalStore>("journal", { entries: [] });
  return { entries: store.entries ?? [] };
}

export function saveJournal(store: JournalStore) {
  writeSlot("journal", store);
}

export type JournalDraft = Omit<JournalEntry, "id" | "at"> & { at?: string };

export function addJournalEntry(store: JournalStore, draft: JournalDraft): JournalStore {
  if (draft.dedupeKey && store.entries.some((e) => e.dedupeKey === draft.dedupeKey)) {
    return store;
  }
  const entry: JournalEntry = {
    ...draft,
    at: draft.at ?? new Date().toISOString(),
    id: `${draft.section}-${draft.dedupeKey ?? Math.random().toString(36).slice(2)}-${Date.now()}`,
  };
  return { entries: [entry, ...store.entries].slice(0, JOURNAL_LIMIT) };
}

export function entriesForSection(store: JournalStore, section: JournalSection) {
  return sortByDate(store.entries.filter((e) => e.section === section));
}

export function sortByDate(entries: JournalEntry[]) {
  return [...entries].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

export function isToday(iso: string) {
  return iso.slice(0, 10) === new Date().toISOString().slice(0, 10);
}

/** "Today you ..." highlights for the top of the journal. */
export function recentDiscoveries(store: JournalStore, limit = 4) {
  return sortByDate(store.entries).filter((e) => isToday(e.at)).slice(0, limit);
}

export function journalCounts(store: JournalStore): Record<JournalSection, number> {
  const counts = Object.fromEntries(
    JOURNAL_SECTIONS.map((s) => [s.id, 0]),
  ) as Record<JournalSection, number>;
  for (const e of store.entries) counts[e.section] = (counts[e.section] ?? 0) + 1;
  return counts;
}
