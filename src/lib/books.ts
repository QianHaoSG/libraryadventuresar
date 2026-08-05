export type ScannedBook = {
  isbn: string;
  title: string;
  authors: string[];
  genre: string;
  description: string;
  publishedYear: string;
  pageCount: number | null;
  cover: string | null;
  scannedAt: string;
  /** True once this book has already granted rewards. */
  rewarded: boolean;
};

const STORAGE_KEY = "libraries-adventure:books:v1";

export function normalizeIsbn(input: string) {
  return input.replace(/[^0-9Xx]/g, "").toUpperCase();
}

export function isValidIsbn(input: string) {
  const v = normalizeIsbn(input);
  return v.length === 10 || v.length === 13;
}

export async function lookupBook(isbnRaw: string): Promise<ScannedBook | null> {
  const isbn = normalizeIsbn(isbnRaw);
  if (!isValidIsbn(isbn)) return null;
  try {
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(isbn)}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      totalItems?: number;
      items?: {
        volumeInfo?: {
          title?: string;
          subtitle?: string;
          authors?: string[];
          categories?: string[];
          description?: string;
          publishedDate?: string;
          pageCount?: number;
          imageLinks?: { thumbnail?: string; smallThumbnail?: string };
        };
      }[];
    };
    const info = data.items?.[0]?.volumeInfo;
    if (!info?.title) return null;
    const cover = (info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? null)?.replace(
      /^http:/,
      "https:",
    );
    return {
      isbn,
      title: info.subtitle ? `${info.title}: ${info.subtitle}` : info.title,
      authors: info.authors ?? ["Unknown scribe"],
      genre: info.categories?.[0] ?? "Uncatalogued Lore",
      description: info.description ?? "No description was recorded for this tome.",
      publishedYear: (info.publishedDate ?? "").slice(0, 4) || "Unknown",
      pageCount: info.pageCount ?? null,
      cover: cover ?? null,
      scannedAt: new Date().toISOString(),
      rewarded: false,
    };
  } catch {
    return null;
  }
}

export function loadScannedBooks(): ScannedBook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ScannedBook[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* fall through */
  }
  return [];
}

export function saveScannedBooks(books: ScannedBook[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books.slice(0, 40)));
  } catch {
    /* storage unavailable */
  }
}

/** Adds a scan, keeping the existing `rewarded` flag so repeats can't farm rewards. */
export function recordScan(books: ScannedBook[], book: ScannedBook) {
  const existing = books.find((b) => b.isbn === book.isbn);
  const merged: ScannedBook = {
    ...book,
    rewarded: existing?.rewarded ?? false,
  };
  return [merged, ...books.filter((b) => b.isbn !== book.isbn)];
}

export function markRewarded(books: ScannedBook[], isbn: string) {
  return books.map((b) => (b.isbn === isbn ? { ...b, rewarded: true } : b));
}

export function alreadyRewarded(books: ScannedBook[], isbn: string) {
  return Boolean(books.find((b) => b.isbn === isbn)?.rewarded);
}
