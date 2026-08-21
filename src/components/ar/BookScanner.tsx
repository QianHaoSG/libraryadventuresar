import { useEffect, useRef, useState } from "react";
import { Loader2, ScanLine, X } from "lucide-react";
import { useLibrary } from "@/hooks/useLibrary";
import { usePlayer } from "@/hooks/usePlayer";
import { useCompanion } from "@/hooks/useCompanion";
import { QuestButton } from "@/components/ar/Primitives";
import { GameModal } from "@/components/ui/GameModal";
import { KnowledgeChallenge } from "@/components/challenge/KnowledgeChallenge";
import { CardRevealModal, type RewardSummary } from "@/components/cards/CardRevealModal";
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
import { type KnowledgeCard } from "@/lib/knowledgeCards";
import { rollPackCard } from "@/lib/cardPacks";
import { domainForBook } from "@/lib/game/bookQuiz";
import {
  findCompletion,
  recordCompletion,
  type CompletedBook,
} from "@/lib/game/bookCompletion";

type BarcodeDetectorLike = {
  detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>;
};

type Phase = "scanning" | "loading" | "found" | "missing" | "completed";
type Status = "idle" | "searching" | "found" | "not-found" | "error";

const REWARDS: RewardSummary = { xp: 50, coins: 20, reputation: 10, friendship: 8 };


/** ISBN scanner + RPG book popup. The AR camera behind stays untouched. */
export function BookScanner({ onClose }: { onClose: () => void }) {
  const {
    currentLibrary,
    awardCard,
    awardLibraryReputation,
    notify,
    collection,
    recordQuestProgress,
  } = useLibrary();

  const { gainXp, gainCoins } = usePlayer();
  const { bond, celebrate } = useCompanion();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);
  const [phase, setPhase] = useState<Phase>("scanning");
  const [book, setBook] = useState<ScannedBook | null>(null);
  const [manual, setManual] = useState("");
  const [supported, setSupported] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [detected, setDetected] = useState<string>("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [previousResult, setPreviousResult] = useState<CompletedBook | null>(null);
  const [reward, setReward] = useState<{ card: KnowledgeCard; isNew: boolean } | null>(null);


  const handleIsbn = async (raw: string) => {
    if (busyRef.current) return;
    const isbn = normalizeIsbn(raw);
    setDetected(isbn);
    setManual(isbn);
    if (isbn.length !== 10 && isbn.length !== 13) {
      setStatus("not-found");
      setErrorText("Book not found. Please check the ISBN and try again.");
      setPhase("missing");
      return;
    }
    busyRef.current = true;
    setStatus("searching");
    setErrorText(null);
    setPhase("loading");
    try {
      const result = await lookupBook(isbn);
      if (!result) {
        setStatus("not-found");
        setErrorText("Book not found. Please check the ISBN and try again.");
        setPhase("missing");
        return;
      }
      const books = recordScan(loadScannedBooks(), result);
      saveScannedBooks(books);
      setBook(books[0] ?? result);
      setPreviousResult(findCompletion(result.isbn));
      setStatus("found");
      setPhase("found");

    } catch (err) {
      console.log("[ISBN] API error:", err);
      setStatus("error");
      setErrorText("Lookup failed. Check your connection and try again.");
      setPhase("missing");
    } finally {
      busyRef.current = false;
    }
  };

  // Live barcode scanning: native BarcodeDetector when available, ZXing otherwise.
  useEffect(() => {
    if (phase !== "scanning") return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let zxingControls: { stop: () => void } | null = null;

    const onHit = (raw: string) => {
      if (cancelled || busyRef.current) return;
      const isbn = normalizeIsbn(raw);
      if (!isValidIsbn(isbn)) return; // ignore price add-ons / non-ISBN barcodes
      console.log("[ISBN] Scanner detected:", isbn);
      cancelled = true; // pause scanning so the same code isn't read repeatedly
      if (timer) clearTimeout(timer);
      zxingControls?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      void handleIsbn(isbn);
    };

    const run = async () => {
      if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
        setSupported(false);
        setCameraError(
          !window.isSecureContext
            ? "Camera needs a secure (https) connection."
            : "This browser does not support camera access.",
        );
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
          audio: false,
        });
      } catch (err) {
        const name = (err as { name?: string })?.name ?? "";
        setSupported(false);
        setCameraError(
          name === "NotAllowedError" || name === "SecurityError"
            ? "Camera permission denied. Enter the ISBN manually below."
            : name === "NotFoundError" || name === "DevicesNotFoundError"
              ? "No camera available on this device."
              : "Camera could not be started. Enter the ISBN manually below.",
        );
        console.log("[ISBN] API error:", err);
        return;
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setSupported(true);
      setCameraError(null);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }

      const Ctor = (
        window as unknown as {
          BarcodeDetector?: new (o?: { formats?: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (Ctor) {
        const detector = new Ctor({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"] });
        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            for (const c of codes) onHit(c.rawValue);
          } catch {
            /* keep scanning */
          }
          if (!cancelled) timer = setTimeout(() => void tick(), 300);
        };
        void tick();
        return;
      }

      // Fallback for Safari / Firefox: ZXing EAN-13 reader.
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.UPC_A,
          BarcodeFormat.UPC_E,
          BarcodeFormat.CODE_128,
        ]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 200 });
        if (cancelled || !videoRef.current) return;
        zxingControls = await reader.decodeFromStream(stream, videoRef.current, (result) => {
          if (result) onHit(result.getText());
        });
      } catch (err) {
        console.log("[ISBN] API error:", err);
        setSupported(false);
        setCameraError("Barcode reading is unavailable here — enter the ISBN manually.");
      }
    };
    void run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      zxingControls?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const rescan = () => {
    setBook(null);
    setManual("");
    setDetected("");
    setStatus("idle");
    setErrorText(null);
    setPreviousResult(null);
    setPhase("scanning");
  };

  /** Gate: a card is only ever granted after the Knowledge Challenge is passed. */
  const openChallenge = () => {
    if (!book) return;
    const done = findCompletion(book.isbn);
    if (done) {
      setPreviousResult(done);
      setPhase("completed");
      return;
    }
    setChallengeOpen(true);
  };

  /** Runs only on a passing score: completion record + rewards + card pack. */
  const handlePass = (score: number, total: number) => {
    if (!book) return;
    setChallengeOpen(false);

    saveScannedBooks(markRewarded(loadScannedBooks(), book.isbn));

    // Real quest progress — recorded once, here, on a genuine pass. No rewards.
    recordQuestProgress("quiz");
    if (domainForBook(book) === "Fantasy") recordQuestProgress("book-fantasy");

    gainXp(REWARDS.xp);

    gainCoins(REWARDS.coins);
    awardLibraryReputation(REWARDS.reputation);
    bond(REWARDS.friendship);
    celebrate();

    // The CURRENT GPS library decides the pack — never the book's genre.
    // Guardian Legendary cards are excluded from this pool by design.
    const owned = collection.filter((c) => c.collectionStatus !== "unowned").map((c) => c.cardId);
    const target = currentLibrary ? rollPackCard(currentLibrary.name, owned) : null;
    const granted = target
      ? awardCard(target.cardId, { isbn: book.isbn, title: book.title })
      : null;


    const entry: CompletedBook = {
      isbn: book.isbn,
      title: book.title,
      author: book.authors.join(", "),
      dateCompleted: new Date().toISOString(),
      score,
      total,
      library: currentLibrary?.name ?? "Unknown Library",
      domain: domainForBook(book),
      cardId: granted?.card.cardId ?? null,
      cardName: granted?.card.cardName ?? null,
    };
    recordCompletion(entry);
    setPreviousResult(entry);

    if (granted) setReward(granted);
    else {
      notify("Knowledge Challenge Complete");
      setPhase("completed");
    }
  };


  return (
    <GameModal label="Book scanner" onClose={onClose} panelClassName="max-w-sm">
      <div className="glass-strong rune-ring relative max-h-[86dvh] w-full overflow-y-auto overscroll-contain rounded-3xl p-5">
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
                {cameraError ?? "This device cannot read barcodes directly — enter the ISBN below."}
              </p>
            )}

            <div className="mt-3 flex gap-2">
              <input
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleIsbn(manual);
                  }
                }}
                onFocus={(e) => {
                  const el = e.currentTarget;
                  // Keep the field above the on-screen keyboard on phones.
                  setTimeout(() => el.scrollIntoView({ block: "center" }), 300);
                }}
                placeholder="ISBN (10 or 13 digits)"
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="search"
                className="min-w-0 flex-1 rounded-full border border-border bg-transparent px-4 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <QuestButton onClick={() => void handleIsbn(manual)}>Look up</QuestButton>
            </div>

            {(detected || status !== "idle") && (
              <div className="mt-3 rounded-2xl border border-border/70 px-3 py-2 text-[10px] leading-relaxed text-muted-foreground">
                <p>
                  Detected ISBN: <span className="text-foreground">{detected || "—"}</span>
                </p>
                <p>
                  Lookup status:{" "}
                  <span className="text-foreground">
                    {status === "searching"
                      ? "Searching"
                      : status === "found"
                        ? "Found"
                        : status === "not-found"
                          ? "Not Found"
                          : status === "error"
                            ? "Error"
                            : "Idle"}
                  </span>
                </p>
              </div>
            )}
          </>
        )}

        {phase === "missing" && (
          <div className="py-6 text-center">
            <ScanLine className="mx-auto h-8 w-8 text-primary" />
            <p className="gold-text font-display mt-3 text-lg">
              This book could not be identified.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {errorText ?? "Book not found. Please check the ISBN and try again."}
            </p>
            {detected && (
              <p className="mt-2 text-[10px] text-muted-foreground">Detected ISBN: {detected}</p>
            )}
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

            {alreadyRewarded(loadScannedBooks(), book.isbn) && (
              <p className="mt-2 text-[11px] text-primary">
                Already claimed — no further rewards from this tome.
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <QuestButton variant="forest" onClick={onClose}>
                Cancel
              </QuestButton>
              <QuestButton onClick={openChallenge}>Start Knowledge Challenge</QuestButton>
            </div>
          </>
        )}

        {phase === "completed" && previousResult && (
          <div className="py-6 text-center">
            <p className="gold-text font-display text-lg">BOOK ALREADY COMPLETED</p>
            <p className="mt-2 text-sm text-muted-foreground">
              You have already completed the Knowledge Challenge for this book.
            </p>
            <div className="mt-4 space-y-1 rounded-2xl border border-border/70 px-3 py-3 text-left text-[11px] text-muted-foreground">
              <p className="text-sm text-foreground">{previousResult.title}</p>
              <p>{previousResult.author}</p>
              <p>
                Score:{" "}
                <span className="text-foreground">
                  {previousResult.score} / {previousResult.total}
                </span>
              </p>
              <p>Completed: {new Date(previousResult.dateCompleted).toLocaleDateString()}</p>
              <p>Library: {previousResult.library}</p>
              <p>Knowledge Domain: {previousResult.domain}</p>
              {previousResult.cardName && <p>Card Obtained: {previousResult.cardName}</p>}
            </div>
            <div className="mt-5 flex justify-center gap-2">
              <QuestButton variant="forest" onClick={onClose}>
                Close
              </QuestButton>
              <QuestButton onClick={rescan}>Scan Another</QuestButton>
            </div>
          </div>
        )}
      </div>

      {challengeOpen && book && (
        <KnowledgeChallenge
          book={book}
          onPass={handlePass}
          onExit={() => setChallengeOpen(false)}
        />
      )}

      {reward && (
        <CardRevealModal
          card={reward.card}
          isNew={reward.isNew}
          packName={currentLibrary?.name ?? "Wandering Archive"}
          rewards={REWARDS}
          onClose={() => {
            setReward(null);
            onClose();
          }}
        />
      )}
    </GameModal>

  );
}
