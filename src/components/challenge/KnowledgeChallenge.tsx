import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { QuestButton } from "@/components/ar/Primitives";
import { GameModal } from "@/components/ui/GameModal";
import type { ScannedBook } from "@/lib/books";
import {
  localQuestionSource,
  passed as isPassing,
  questionCountFor,
  type BookQuizQuestion,
  type QuestionSource,
} from "@/lib/game/bookQuiz";

/**
 * Reusable Knowledge Challenge modal.
 * Deliberately independent of the scanner, the card pack and the reward system
 * so the Guardian Battle system can reuse it later.
 */
export function KnowledgeChallenge({
  book,
  source = localQuestionSource,
  onPass,
  onExit,
}: {
  book: ScannedBook;
  source?: QuestionSource;
  onPass: (score: number, total: number) => void;
  onExit: () => void;
}) {
  const total = useMemo(() => questionCountFor(book.pageCount), [book.pageCount]);
  const [questions, setQuestions] = useState<BookQuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [phase, setPhase] = useState<"quiz" | "passed" | "failed" | "preparing">("quiz");
  const [round, setRound] = useState(0);

  const load = useCallback(async () => {
    setQuestions(null);
    const qs = await source(book, total);
    setQuestions(qs);
    setIndex(0);
    setScore(0);
    setPicked(null);
    setPhase("quiz");
  }, [book, source, total]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  /* Kept in a ref so a parent re-render can't restart the reward timer. */
  const passRef = useRef<() => void>(() => {});
  passRef.current = () => onPass(score, questions?.length ?? total);

  useEffect(() => {
    if (phase !== "preparing") return;
    const t = setTimeout(() => passRef.current(), 1200);
    return () => clearTimeout(t);
  }, [phase]);

  const question = questions?.[index] ?? null;
  const count = questions?.length ?? total;

  const choose = (i: number) => {
    if (picked !== null || !question) return;
    setPicked(i);
    if (i === question.answerIndex) setScore((s) => s + 1);
  };

  const next = () => {
    if (!questions) return;
    const last = index + 1 >= questions.length;
    if (!last) {
      setIndex((i) => i + 1);
      setPicked(null);
      return;
    }
    setPhase(isPassing(score, questions.length) ? "passed" : "failed");
  };

  return (
    <GameModal label="Knowledge challenge" dismissible={false} panelClassName="max-w-sm">
      <div className="glass-strong rune-ring relative max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-3xl p-5">
        {/* --------------------------- book header --------------------------- */}
        <div className="flex gap-3">
          <div
            className="h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-border"
            style={{ background: "var(--gradient-forest)" }}
          >
            {book.cover ? (
              <img
                src={book.cover}
                alt={`Cover of ${book.title}`}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              Knowledge Challenge
            </p>
            <h3 className="gold-text font-display text-base leading-tight">{book.title}</h3>
            <p className="text-[11px] text-muted-foreground">{book.authors.join(", ")}</p>
          </div>
        </div>

        {phase === "quiz" && (
          <>
            <div className="mt-4 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                Question {Math.min(index + 1, count)} / {count}
              </span>
              <span className="text-foreground">Score {score}</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{
                  width: `${((picked !== null ? index + 1 : index) / count) * 100}%`,
                  background: "var(--gradient-gold)",
                }}
              />
            </div>

            {!question && (
              <div className="grid place-items-center py-10">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
              </div>
            )}

            {question && (
              <>
                <p className="mt-4 text-sm leading-relaxed text-foreground">{question.prompt}</p>
                {question.kind === "knowledge" && (
                  <p className="mt-1 text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                    Knowledge question
                  </p>
                )}

                <div className="mt-3 space-y-2">
                  {question.choices.map((c, i) => {
                    const correct = i === question.answerIndex;
                    const chosen = picked === i;
                    const show = picked !== null;
                    return (
                      <button
                        key={c}
                        onClick={() => choose(i)}
                        disabled={show}
                        className="w-full rounded-2xl border px-3 py-2 text-left text-xs transition-colors"
                        style={{
                          borderColor: show && correct ? "var(--forest)" : chosen ? "var(--ember)" : undefined,
                          background:
                            show && correct
                              ? "color-mix(in srgb, var(--forest) 25%, transparent)"
                              : chosen
                                ? "color-mix(in srgb, var(--ember) 22%, transparent)"
                                : undefined,
                        }}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>

                {picked !== null && (
                  <div className="mt-3 rounded-2xl border border-border/70 px-3 py-2">
                    <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      {picked === question.answerIndex ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-primary" /> Correct — +1 point
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-destructive" /> Not quite — 0 points
                        </>
                      )}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{question.explanation}</p>
                    <div className="mt-2 flex justify-end">
                      <QuestButton onClick={next}>
                        {index + 1 >= count ? "Finish" : "Continue"}
                      </QuestButton>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {phase === "passed" && (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-primary" />
            <p className="gold-text font-display mt-3 text-lg">KNOWLEDGE CHALLENGE COMPLETE!</p>
            <p className="mt-2 text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
              Score
            </p>
            <p className="font-display text-2xl text-foreground">
              {score} / {count}
            </p>
            <div className="mt-5 flex justify-center">
              <QuestButton onClick={() => setPhase("preparing")}>Claim Rewards</QuestButton>
            </div>
          </div>
        )}

        {phase === "preparing" && (
          <div className="py-10 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="gold-text font-display mt-3 text-lg">Book Completed</p>
            <p className="mt-1 animate-pulse text-sm text-muted-foreground">Rewards Preparing…</p>
          </div>
        )}

        {phase === "failed" && (
          <div className="py-6 text-center">
            <XCircle className="mx-auto h-9 w-9 text-destructive" />
            <p className="font-display mt-3 text-lg text-foreground">KNOWLEDGE CHALLENGE FAILED</p>
            <p className="mt-2 text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
              Score
            </p>
            <p className="font-display text-2xl text-foreground">
              {score} / {count}
            </p>
            <p className="mt-2 text-[11px] text-muted-foreground">
              You need at least 80% to claim the tome's reward.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <QuestButton variant="forest" onClick={onExit}>
                Return to Book
              </QuestButton>
              <QuestButton onClick={() => setRound((r) => r + 1)}>Try Again</QuestButton>
            </div>
          </div>
        )}
      </div>
    </GameModal>
  );
}
