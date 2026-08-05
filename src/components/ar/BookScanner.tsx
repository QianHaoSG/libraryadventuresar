import { useEffect, useRef, useState } from "react";
import { Loader2, ScanLine, X } from "lucide-react";
import { useLibrary } from "@/hooks/useLibrary";
import { usePlayer } from "@/hooks/usePlayer";
import { QuestButton } from "@/components/ar/Primitives";
import {
  alreadyRewarded,
  isValidIsbn,
  loadScannedBooks,
  lookupBook,
  markRewarded,
  normalizeIsbn,
  recordScan,
  saveScannedBooks,
  type ScannedBook,
} from "@/lib/books";
import { cardsForLibrary } from "@/lib/knowledgeCards";

type BarcodeDetectorLike = {
  detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>;
};

type Phase = "scanning" | "loading" | "found" | "missing";

/** ISBN scanner + RPG book popup. The AR camera behind stays untouched. */
export function BookScanner({ onClose }: { onClose: () => void }) {
  const { currentLibrary, awardCard, notify } = useLibrary();
  const { gainXp, gainCoins } = usePlayer();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [phase, setPhase] = useState<Phase>("scanning");
  const [book, setBook] = useState<ScannedBook | null>(null);
  const [manual, setManual] = useState("");
  const [supported, setSupported] = useState(true);

  const handleIsbn = async (raw: string) => {
    const isbn = normalizeIsbn(raw);
    if (!isValidIsbn(isbn)) {
      setPhase("missing");
      return;
    }
    setPhase("loading");
    const result = await lookupBook(isbn);
    if (!result) {
      setPhase("missing");
      return;
    }
    const books = recordScan(loadScannedBooks(), result);
    saveScannedBooks(books);
    setBook(books[0] ?? result);
    setPhase("found");
  };

  // Live barcode scanning when the browser supports BarcodeDetector.
  useEffect(() => {
    if (phase !== "scanning") return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const run = async () => {
      const Ctor = (
        window as unknown as {
          BarcodeDetector?: new (o?: { formats?: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;
      if (!Ctor || !navigator.mediaDevices?.getUserMedia) {
        setSupported(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        const detector = new Ctor({ formats: ["ean_13", "ean_8", "upc_a", "code_128"] });
        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const hit = codes.find((c) => isValidIsbn(c.rawValue));
            if (hit) {
              void handleIsbn(hit.rawValue);
              return;
            }
          } catch {
            /* keep scanning */
          }
          timer = setTimeout(() => void tick(), 400);
        };
        void tick();
      } catch {
        setSupported(false);
      }
    };
    void run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const rescan = () => {
    setBook(null);
    setManual("");
    setPhase("scanning");
  };

  const startChallenge = () => {
    if (!book) return;
    const books = loadScannedBooks();
    if (alreadyRewarded(books, book.isbn)) {
      notify("This tome has already been claimed");
      onClose();
      return;
    }
    saveScannedBooks(markRewarded(books, book.isbn));
    gainXp(50);
    gainCoins(20);
    const pool = currentLibrary ? cardsForLibrary(currentLibrary.name) : [];
    const target = pool.find((c) => c.rarity !== "Legendary") ?? pool[0];
    if (target) awardCard(target.cardId, { isbn: book.isbn, title: book.title });
    else notify("Knowledge Challenge Complete");
    onClose();
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 grid place-items-center px-4">
      <div className="absolute inset-0 bg-background/75 backdrop-blur-[3px]" onClick={onClose} />

      <div className="animate-rise-in glass-strong rune-ring relative max-h-[86%] w-full max-w-sm overflow-y-auto rounded-3xl p-5">
        <button
          onClick={onClose}
          aria-label="Close scanner"
          className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-full border border-border text-muted-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        {(phase === "scanning" || phase === "loading") && (
          <>
            <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              Tome Scanner
            </p>
            <h3 className="gold-text font-display mt-1 text-xl">Scan an ISBN barcode</h3>

            <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-muted">
              <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-[var(--gold)]/70" />
              {phase === "loading" && (
                <div className="absolute inset-0 grid place-items-center bg-background/60">
                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                </div>
              )}
            </div>

            {!supported && (
              <p className="mt-3 text-[11px] text-muted-foreground">
                This device cannot read barcodes directly — enter the ISBN below.
              </p>
            )}

            <div className="mt-3 flex gap-2">
              <input
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder="ISBN (10 or 13 digits)"
                inputMode="numeric"
                className="min-w-0 flex-1 rounded-full border border-border bg-transparent px-4 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <QuestButton onClick={() => void handleIsbn(manual)}>Look up</QuestButton>
            </div>
          </>
        )}

        {phase === "missing" && (
          <div className="py-6 text-center">
            <ScanLine className="mx-auto h-8 w-8 text-primary" />
            <p className="gold-text font-display mt-3 text-lg">
              This book could not be identified.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              The runes were unreadable. Try another tome.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <QuestButton variant="forest" onClick={onClose}>
                Cancel
              </QuestButton>
              <QuestButton onClick={rescan}>Scan Again</QuestButton>
            </div>
          </div>
        )}

        {phase === "found" && book && (
          <>
            <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              Tome Identified
            </p>
            <div className="mt-3 flex gap-3">
              <div
                className="h-32 w-22 shrink-0 overflow-hidden rounded-xl border border-border"
                style={{ background: "var(--gradient-forest)", width: "5.5rem" }}
              >
                {book.cover ? (
                  <img
                    src={book.cover}
                    alt={`Cover of ${book.title}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-[10px] text-muted-foreground">
                    No cover
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="gold-text font-display text-lg leading-tight">{book.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{book.authors.join(", ")}</p>
                <p className="mt-2 text-[11px] text-foreground">{book.genre}</p>
                <p className="text-[11px] text-muted-foreground">
                  {book.publishedYear}
                  {book.pageCount ? ` · ${book.pageCount} pages` : ""}
                </p>
                <p className="text-[10px] text-muted-foreground">ISBN {book.isbn}</p>
              </div>
            </div>

            <p className="mt-3 line-clamp-5 text-xs leading-relaxed text-muted-foreground">
              {book.description}
            </p>

            {book.rewarded && (
              <p className="mt-2 text-[11px] text-primary">
                Already claimed — no further rewards from this tome.
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <QuestButton variant="forest" onClick={onClose}>
                Cancel
              </QuestButton>
              <QuestButton onClick={startChallenge}>Start Knowledge Challenge</QuestButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
