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

/** ISBN is always a STRING. Strips spaces, hyphens and any other noise. */
export function normalizeIsbn(input: string) {
  const cleaned = String(input ?? "")
    .replace(/[^0-9Xx]/g, "")
    .toUpperCase();
  // "X" is only legal as the final ISBN-10 check digit.
  return cleaned.replace(/X(?=.)/g, "");
}

function isbn10Checksum(v: string) {
  if (!/^[0-9]{9}[0-9X]$/.test(v)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const c = v[i]!;
    sum += (c === "X" ? 10 : Number(c)) * (10 - i);
  }
  return sum % 11 === 0;
}

function isbn13Checksum(v: string) {
  if (!/^[0-9]{13}$/.test(v)) return false;
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(v[i]) * (i % 2 === 0 ? 1 : 3);
  return sum % 10 === 0;
}

export function isValidIsbn(input: string) {
  const v = normalizeIsbn(input);
  if (v.length === 10) return isbn10Checksum(v);
  if (v.length === 13) return (v.startsWith("978") || v.startsWith("979")) && isbn13Checksum(v);
  return false;
}

export function isbn10To13(v: string): string | null {
  if (v.length !== 10) return null;
  const core = `978${v.slice(0, 9)}`;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(core[i]) * (i % 2 === 0 ? 1 : 3);
  return `${core}${(10 - (sum % 10)) % 10}`;
}

export function isbn13To10(v: string): string | null {
  if (v.length !== 13 || !v.startsWith("978")) return null;
  const core = v.slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(core[i]) * (10 - i);
  const check = (11 - (sum % 11)) % 11;
  return `${core}${check === 10 ? "X" : String(check)}`;
}

/** All string forms of the same ISBN, used to verify Google's answer. */
export function isbnVariants(isbn: string): string[] {
  const set = new Set<string>([isbn]);
  const as13 = isbn10To13(isbn);
  const as10 = isbn13To10(isbn);
  if (as13) set.add(as13);
  if (as10) set.add(as10);
  return [...set];
}

type VolumeInfo = {
  title?: string;
  subtitle?: string;
  authors?: string[];
  categories?: string[];
  description?: string;
  publishedDate?: string;
  pageCount?: number;
  imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  industryIdentifiers?: { type?: string; identifier?: string }[];
};

type VolumesResponse = { totalItems?: number; items?: { volumeInfo?: VolumeInfo }[] };

async function fetchVolumes(url: string): Promise<VolumesResponse | null> {
  console.log("[ISBN] API request:", url);
  const res = await fetch(url);
  if (!res.ok) {
    console.log("[ISBN] API error:", res.status, res.statusText);
    return null;
  }
  const data = (await res.json()) as VolumesResponse;
  console.log("[ISBN] API response:", { totalItems: data.totalItems, items: data.items?.length ?? 0 });
  return data;
}

/** Does this volume actually carry one of the ISBN variants we asked for? */
function matchesIsbn(info: VolumeInfo, variants: string[]) {
  const ids = (info.industryIdentifiers ?? [])
    .map((i) => normalizeIsbn(i.identifier ?? ""))
    .filter(Boolean);
  if (ids.length === 0) return false;
  return ids.some((id) => variants.includes(id));
}

function toScannedBook(isbn: string, info: VolumeInfo): ScannedBook {
  const cover = (info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? null)?.replace(
    /^http:/,
    "https:",
  );
  return {
    isbn,
    title: info.subtitle ? `${info.title}: ${info.subtitle}` : info.title!,
    authors: info.authors ?? ["Unknown scribe"],
    genre: info.categories?.[0] ?? "Uncatalogued Lore",
    description: info.description ?? "No description was recorded for this tome.",
    publishedYear: (info.publishedDate ?? "").slice(0, 4) || "Unknown",
    pageCount: info.pageCount ?? null,
    cover: cover ?? null,
    scannedAt: new Date().toISOString(),
    rewarded: false,
  };
}

/** Secondary source, used only when Google Books is unavailable or empty. */
async function lookupOpenLibrary(isbn: string, variants: string[]): Promise<ScannedBook | null> {
  for (const v of variants) {
    const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${v}&format=json&jscmd=data`;
    console.log("[ISBN] API request:", url);
    const res = await fetch(url);
    if (!res.ok) {
      console.log("[ISBN] API error:", res.status, res.statusText);
      continue;
    }
    const data = (await res.json()) as Record<
      string,
      {
        title?: string;
        subtitle?: string;
        authors?: { name?: string }[];
        subjects?: { name?: string }[];
        publish_date?: string;
        number_of_pages?: number;
        cover?: { medium?: string; large?: string };
        excerpts?: { text?: string }[];
      }
    >;
    console.log("[ISBN] API response:", { keys: Object.keys(data).length });
    const entry = data[`ISBN:${v}`];
    if (!entry?.title) continue;
    const book: ScannedBook = {
      isbn,
      title: entry.subtitle ? `${entry.title}: ${entry.subtitle}` : entry.title,
      authors: entry.authors?.map((a) => a.name ?? "").filter(Boolean) ?? ["Unknown scribe"],
      genre: entry.subjects?.[0]?.name ?? "Uncatalogued Lore",
      description: entry.excerpts?.[0]?.text ?? "No description was recorded for this tome.",
      publishedYear: (entry.publish_date ?? "").match(/\d{4}/)?.[0] ?? "Unknown",
      pageCount: entry.number_of_pages ?? null,
      cover: (entry.cover?.large ?? entry.cover?.medium ?? null)?.replace(/^http:/, "https:") ?? null,
      scannedAt: new Date().toISOString(),
      rewarded: false,
    };
    console.log("[ISBN] Book found:", book.title, "by", book.authors.join(", "));
    return book;
  }
  return null;
}

export async function lookupBook(isbnRaw: string): Promise<ScannedBook | null> {
  const isbn = normalizeIsbn(isbnRaw);
  console.log("[ISBN] Normalized ISBN:", isbn);
  if (isbn.length !== 10 && isbn.length !== 13) {
    console.log("[ISBN] Book not found: malformed ISBN", isbn);
    return null;
  }
  const variants = isbnVariants(isbn);
  const queries = [
    ...variants.map((v) => `https://www.googleapis.com/books/v1/volumes?q=isbn:${v}`),
    // Fallback: plain keyword search on the raw digits.
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(isbn)}`,
  ];

  try {
    for (const url of queries) {
      const data = await fetchVolumes(url);
      const items = data?.items ?? [];
      const hit = items.find((i) => i.volumeInfo?.title && matchesIsbn(i.volumeInfo, variants));
      if (hit?.volumeInfo) {
        const book = toScannedBook(isbn, hit.volumeInfo);
        console.log("[ISBN] Book found:", book.title, "by", book.authors.join(", "));
        return book;
      }
    }
    const fallback = await lookupOpenLibrary(isbn, variants);
    if (fallback) return fallback;
    console.log("[ISBN] Book not found:", isbn);
    return null;

  } catch (err) {
    console.log("[ISBN] API error:", err);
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
