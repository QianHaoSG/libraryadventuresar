/**
 * Knowledge Challenge question generation.
 *
 * Pure logic, no UI, no scanner/lookup dependencies. Questions are derived from
 * the scanned book's own metadata (title, author, genre, description, published
 * info, page count) so they are always related to the book in hand.
 *
 * The `QuestionSource` interface exists so a future AI question-generation
 * service can replace `localQuestionSource` without touching the UI.
 */
import type { ScannedBook } from "@/lib/books";
import type { KnowledgeDomain } from "@/lib/knowledgeCards";
import { QUESTION_BANK } from "@/lib/game/quiz";

export type BookQuizQuestion = {
  id: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  /** "book" = derived from this book's metadata, "knowledge" = general domain question. */
  kind: "book" | "knowledge";
};

export type QuestionSource = (book: ScannedBook, count: number) => Promise<BookQuizQuestion[]>;

export const PASS_RATIO = 0.8;

/** Short book -> 3, normal novel -> 5, long book -> 10. Unknown -> 5. */
export function questionCountFor(pageCount: number | null): number {
  if (!pageCount || pageCount <= 0) return 5;
  if (pageCount < 200) return 3;
  if (pageCount >= 500) return 10;
  return 5;
}

export function passed(score: number, total: number) {
  return total > 0 && score / total >= PASS_RATIO;
}

/* ----------------------------- domain mapping ---------------------------- */

const DOMAIN_HINTS: [KnowledgeDomain, RegExp][] = [
  ["Fantasy", /fantasy|magic|myth|fiction|juvenile|young adult|adventure/i],
  ["Science", /science|physics|chemistry|math|medicine|space/i],
  ["History", /history|historical|war|ancient|civilis|civiliz/i],
  ["Technology", /technolog|computer|engineering|software|internet|data/i],
  ["Nature", /nature|animal|plant|environment|ecolog|garden/i],
  ["Business", /business|econom|finance|management|market/i],
  ["Biography", /biograph|memoir|autobiograph/i],
  ["Arts", /art|music|photograph|design|drama|poetry|film/i],
  ["Languages", /language|linguist|grammar|dictionar/i],
];

export function domainForBook(book: Pick<ScannedBook, "genre">): KnowledgeDomain {
  for (const [domain, re] of DOMAIN_HINTS) if (re.test(book.genre)) return domain;
  return "Fantasy";
}

/* --------------------------------- utils --------------------------------- */

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/** Builds a 4-option question, shuffling the answer into a random slot. */
function make(
  id: string,
  prompt: string,
  answer: string,
  distractors: string[],
  explanation: string,
  kind: BookQuizQuestion["kind"] = "book",
): BookQuizQuestion | null {
  const unique = distractors.filter((d) => d && d.trim() && d !== answer);
  const picked = [...new Set(unique)].slice(0, 3);
  if (!answer || picked.length < 3) return null;
  const choices = shuffle([answer, ...picked]);
  return { id, prompt, choices, answerIndex: choices.indexOf(answer), explanation, kind };
}

const AUTHOR_POOL = [
  "Isabel Allende",
  "Haruki Murakami",
  "Chimamanda Ngozi Adichie",
  "Terry Pratchett",
  "Ursula K. Le Guin",
  "Catherine Lim",
  "Kazuo Ishiguro",
  "Neil Gaiman",
  "Margaret Atwood",
  "Amitav Ghosh",
];

const GENRE_POOL = [
  "Poetry",
  "Cookery",
  "Travel Writing",
  "Astronomy",
  "Architecture",
  "Sports",
  "Law",
  "Philosophy",
];

const TITLE_NOISE = [
  "The Lantern of Quiet Rooms",
  "A Catalogue of Missing Afternoons",
  "Notes from the Fifth Shelf",
  "The Weight of Borrowed Days",
  "Chronicle of the Paper Sea",
];

function firstSentence(text: string) {
  const clean = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const match = clean.match(/^.{25,150}?[.!?](\s|$)/);
  return (match?.[0] ?? clean.slice(0, 120)).trim();
}

function pageBucket(pages: number) {
  if (pages < 150) return "Fewer than 150 pages";
  if (pages < 300) return "Between 150 and 299 pages";
  if (pages < 500) return "Between 300 and 499 pages";
  return "500 pages or more";
}

const PAGE_BUCKETS = [
  "Fewer than 150 pages",
  "Between 150 and 299 pages",
  "Between 300 and 499 pages",
  "500 pages or more",
];

/* ------------------------- local question generation --------------------- */

/** Every question that can be built from this book's metadata. */
export function buildBookQuestions(book: ScannedBook): BookQuizQuestion[] {
  const out: (BookQuizQuestion | null)[] = [];
  const author = book.authors[0] ?? "";
  const year = Number(book.publishedYear);

  out.push(
    make(
      "bq-author",
      `Who is credited as the author of “${book.title}”?`,
      author,
      shuffle(AUTHOR_POOL).slice(0, 4),
      `${book.title} is credited to ${author}.`,
    ),
  );

  out.push(
    make(
      "bq-title",
      "Which title matches the book you just scanned?",
      book.title,
      shuffle(TITLE_NOISE).slice(0, 4),
      `You scanned “${book.title}”.`,
    ),
  );

  if (Number.isFinite(year) && year > 1000) {
    out.push(
      make(
        "bq-year",
        `In which year was this edition of “${book.title}” published?`,
        String(year),
        [String(year - 3), String(year + 4), String(year - 11), String(year + 9)],
        `This edition is dated ${year}.`,
      ),
    );
  }

  if (book.genre && book.genre !== "Uncatalogued Lore") {
    out.push(
      make(
        "bq-genre",
        `Under which category is “${book.title}” catalogued?`,
        book.genre,
        shuffle(GENRE_POOL).slice(0, 4),
        `The catalogue records it as ${book.genre}.`,
      ),
    );
  }

  if (book.pageCount) {
    out.push(
      make(
        "bq-pages",
        "How long is this edition?",
        pageBucket(book.pageCount),
        PAGE_BUCKETS,
        `This edition runs to ${book.pageCount} pages.`,
      ),
    );
  }

  const desc = book.description ?? "";
  if (desc && desc.length > 60) {
    const sentence = firstSentence(desc);
    out.push(
      make(
        "bq-desc",
        "Which line comes from this book's own description?",
        sentence,
        [
          "A practical handbook for repairing bicycle gears at home.",
          "An illustrated survey of volcanic activity in Iceland.",
          "A collection of recipes gathered from coastal fishing towns.",
          "A beginner's guide to double-entry bookkeeping.",
        ],
        "That line is taken directly from the book's catalogue description.",
      ),
    );

    const words = [...new Set(desc.toLowerCase().match(/\b[a-z]{6,}\b/g) ?? [])];
    const keyword = words[Math.floor(words.length / 3)] ?? words[0];
    if (keyword) {
      out.push(
        make(
          "bq-keyword",
          "Which of these words appears in this book's description?",
          keyword,
          ["carburettor", "sonata", "quarry", "pastry", "thermostat"],
          `“${keyword}” appears in the description of ${book.title}.`,
        ),
      );
    }
  }

  out.push(
    make(
      "bq-isbn",
      "Which ISBN identifies this exact edition?",
      book.isbn,
      [
        book.isbn.slice(0, -3) + "111",
        book.isbn.slice(0, -4) + "9042",
        "9" + book.isbn.slice(1, -1) + "7",
        book.isbn.split("").reverse().join(""),
      ],
      `The scanned barcode reads ${book.isbn}.`,
    ),
  );

  if (book.authors.length > 0) {
    const surname = (author.split(" ").pop() ?? author).trim();
    out.push(
      make(
        "bq-shelf",
        "On a fiction shelf ordered by author surname, under which letter would you find this book?",
        (surname[0] ?? "A").toUpperCase(),
        ["Q", "Z", "X", "V", "Y", "K"],
        `${author} is shelved under ${(surname[0] ?? "A").toUpperCase()}.`,
      ),
    );
  }

  return out.filter((q): q is BookQuizQuestion => q !== null);
}

/** Fills any shortfall with general knowledge questions from the book's domain. */
function knowledgeFillers(domain: KnowledgeDomain, count: number): BookQuizQuestion[] {
  const pool = [
    ...shuffle(QUESTION_BANK.filter((q) => q.domain === domain)),
    ...shuffle(QUESTION_BANK.filter((q) => q.domain !== domain)),
  ];
  return pool.slice(0, count).map((q) => {
    const answer = q.choices[q.answerIndex]!;
    const choices = shuffle(q.choices);
    return {
      id: `kq-${q.id}`,
      prompt: q.prompt,
      choices,
      answerIndex: choices.indexOf(answer),
      explanation: q.explanation,
      kind: "knowledge" as const,
    };
  });
}

/** Local (offline) question source — the default for the prototype. */
export const localQuestionSource: QuestionSource = async (book, count) => {
  const bookQuestions = shuffle(buildBookQuestions(book)).slice(0, count);
  if (bookQuestions.length >= count) return bookQuestions;
  const fillers = knowledgeFillers(domainForBook(book), count - bookQuestions.length);
  return [...bookQuestions, ...fillers].slice(0, count);
};
