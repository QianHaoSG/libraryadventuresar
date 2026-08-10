/**
 * Book completion ledger — records which books have passed their Knowledge
 * Challenge so the same tome cannot be farmed for repeated card rewards.
 * Pure persistence logic, kept separate from the scanner and the quiz.
 */
import type { KnowledgeDomain } from "@/lib/knowledgeCards";

export type CompletedBook = {
  isbn: string;
  title: string;
  author: string;
  dateCompleted: string;
  score: number;
  total: number;
  library: string;
  domain: KnowledgeDomain;
  cardId: string | null;
  cardName: string | null;
};

const STORAGE_KEY = "libraries-adventure:completed-books:v1";

export function loadCompletedBooks(): CompletedBook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CompletedBook[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* fall through */
  }
  return [];
}

export function saveCompletedBooks(books: CompletedBook[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books.slice(0, 200)));
  } catch {
    /* storage unavailable */
  }
}

export function findCompletion(isbn: string): CompletedBook | null {
  return loadCompletedBooks().find((b) => b.isbn === isbn) ?? null;
}

export function isBookCompleted(isbn: string) {
  return findCompletion(isbn) !== null;
}

/** Adds (or refreshes) a completion record and persists it. */
export function recordCompletion(entry: CompletedBook): CompletedBook[] {
  const books = loadCompletedBooks();
  const next = [entry, ...books.filter((b) => b.isbn !== entry.isbn)];
  saveCompletedBooks(next);
  return next;
}
