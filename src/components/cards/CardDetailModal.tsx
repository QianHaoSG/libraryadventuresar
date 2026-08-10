import { useEffect } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Layers, Lock, Sparkles, X } from "lucide-react";
import { Meter } from "@/components/ar/Primitives";
import { CardSleeveLayer } from "@/components/cosmetics/CosmeticVisuals";
import { RARITY_STYLE, type KnowledgeCard } from "@/lib/knowledgeCards";
import { isOwned } from "@/lib/game/collection";
import { cardDescription, cardInsight, cardProgress, MAX_CARD_LEVEL } from "@/lib/game/cardLore";
import { useGameSafe } from "@/hooks/useGame";
import { DECK_SIZE } from "@/lib/game/deck";
import type { Cosmetic } from "@/lib/game/shop";
import { CardArtworkImage, hasCardImage } from "@/components/cards/CardArtworkImage";
import { cn } from "@/lib/utils";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="glass-panel rounded-xl px-3 py-2">
      <p className="text-[9px] tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      <p className="mt-0.5 truncate text-xs font-semibold text-foreground">{value}</p>
    </div>
  );
}

function formatDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Card Detail view — a collectible-RPG style sheet for a single Knowledge Card.
 * Reads only existing KnowledgeCard fields and hides any section that is absent.
 */
export function CardDetailModal({
  card,
  sleeve,
  onClose,
}: {
  card: KnowledgeCard;
  sleeve?: Cosmetic | undefined;
  onClose: () => void;
}) {
  const owned = isOwned(card);
  const style = RARITY_STYLE[card.rarity];
  const progress = cardProgress(card);
  const insight = owned ? cardInsight(card) : null;
  const obtained = formatDate(card.dateObtained);
  const game = useGameSafe();
  const inDeck = game?.deck.cardIds.includes(card.cardId) ?? false;
  const deckFull = (game?.deck.cardIds.length ?? 0) >= DECK_SIZE;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const dramatic = card.rarity === "Epic" || card.rarity === "Legendary";

  const overlay = (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-background/75 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`${card.cardName} details`}
      onClick={onClose}
    >
      <div
        className="animate-rise-in w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="glass-strong relative max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-3xl"
          style={{
            WebkitOverflowScrolling: "touch",
            boxShadow: owned ? `0 0 0 1px ${style.ring}` : undefined,
          }}
        >
          <button
            onClick={onClose}
            aria-label="Close card detail"
            className="glass-panel absolute top-3 right-3 z-10 rounded-full p-2 text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Artwork */}
          <div
            className={cn(
              "relative grid h-40 w-full place-items-center overflow-hidden rounded-2xl",
              dramatic && owned && "animate-pulse-glow",
              card.rarity === "Legendary" && owned && "shimmer",
            )}
            style={{
              background: card.artwork.gradient,
              boxShadow: owned ? `inset 0 0 0 2px ${style.ring}` : undefined,
              filter: owned ? undefined : "grayscale(0.7) brightness(0.6)",
            }}
          >
            <CardSleeveLayer cosmetic={sleeve} />
            <CardArtworkImage card={card} />
            {owned ? (
              hasCardImage(card) ? null : (
                <Sparkles className="relative h-12 w-12 text-primary-foreground" />
              )
            ) : (
              <Lock className="relative h-10 w-10 text-primary-foreground" />
            )}
            <span className="glass-panel absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] uppercase">
              {card.cardCode || card.cardType}
            </span>
            <span
              className="absolute right-2 bottom-2 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] uppercase"
              style={{ background: style.ring, color: "var(--background)" }}
            >
              {card.rarity}
            </span>
          </div>

          {/* Identity */}
          <h3 className="font-display gold-text mt-3 pr-10 text-2xl leading-tight">
            {card.cardName}
          </h3>
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {card.rarity} · {card.domain} · {card.genre}
            {card.cardType !== "Normal" ? ` · ${card.cardType}` : ""}
          </p>

          {!owned && (
            <p className="glass-panel mt-3 rounded-xl px-3 py-2 text-xs text-muted-foreground">
              <span className="gold-text font-semibold">Not Yet Discovered</span> — this card is
              still sealed in {card.collectionSet}. Its lore unlocks once you earn it at{" "}
              {card.libraryOrigin}.
            </p>
          )}

          {owned && (
            <>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground italic">
                {cardDescription(card)}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="glass-panel rounded-xl px-3 py-2">
                  <p className="text-[9px] tracking-[0.14em] text-muted-foreground uppercase">
                    Knowledge Power
                  </p>
                  <p className="gold-text text-lg font-bold tabular-nums">{card.knowledgePower}</p>
                </div>
                <div className="glass-panel rounded-xl px-3 py-2">
                  <p className="text-[9px] tracking-[0.14em] text-muted-foreground uppercase">
                    Card Level
                  </p>
                  <p className="text-lg font-bold tabular-nums">
                    Level {progress.level}
                    {progress.maxed && (
                      <span className="ml-1 text-[10px] text-muted-foreground">MAX</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Experience */}
              <div className="glass-panel mt-2 rounded-xl px-3 py-2">
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span className="tracking-[0.14em] uppercase">Card Experience</span>
                  <span className="tabular-nums">
                    {progress.maxed
                      ? `Max level ${MAX_CARD_LEVEL}`
                      : `${progress.xpIntoLevel} / ${progress.xpForLevel} XP`}
                  </span>
                </div>
                <div className="mt-2">
                  <Meter value={progress.xpIntoLevel} max={progress.xpForLevel} />
                </div>
                <p className="mt-1.5 text-[10px] text-muted-foreground">
                  Duplicates Owned: {card.duplicateCount}
                  {card.duplicateCount > 0
                    ? " — duplicate cards contribute XP toward upgrading this card."
                    : ""}
                </p>
              </div>

              {/* Passive ability */}
              <div className="glass-panel mt-2 rounded-xl px-3 py-2">
                <p className="text-[9px] tracking-[0.14em] text-muted-foreground uppercase">
                  Passive Ability
                </p>
                <p className="mt-0.5 text-xs font-semibold text-primary">
                  {card.passiveAbility.name}
                </p>
                <p className="text-[11px] text-muted-foreground">{card.passiveAbility.detail}</p>
              </div>

              {/* Knowledge insight */}
              {insight && (
                <div className="glass-panel mt-2 rounded-xl px-3 py-2">
                  <p className="text-[9px] tracking-[0.14em] text-muted-foreground uppercase">
                    Knowledge Insight
                  </p>
                  <p className="mt-0.5 text-xs text-foreground">{insight}</p>
                </div>
              )}
            </>
          )}

          {/* Meta */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Row label="Collection Set" value={card.collectionSet} />
            <Row label="Library Origin" value={card.libraryOrigin} />
            <Row label="Knowledge Domain" value={card.domain} />
            <Row label="Genre" value={card.genre} />
            {owned && obtained && <Row label="Date Obtained" value={obtained} />}
            {owned && card.firstOwner && <Row label="First Owner" value={card.firstOwner} />}
          </div>

          {/* Book source */}
          {owned && card.bookSource && (
            <div className="glass-panel mt-2 rounded-xl px-3 py-2">
              <p className="flex items-center gap-1.5 text-[9px] tracking-[0.14em] text-muted-foreground uppercase">
                <BookOpen className="h-3 w-3" /> Book Source
              </p>
              <p className="mt-0.5 text-xs font-semibold">{card.bookSource.title}</p>
              {"author" in card.bookSource && (card.bookSource as { author?: string }).author && (
                <p className="text-[11px] text-muted-foreground">
                  {(card.bookSource as { author?: string }).author}
                </p>
              )}
              <p className="text-[10px] text-muted-foreground tabular-nums">
                ISBN {card.bookSource.isbn} · Scanned at {card.libraryOrigin}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="mt-4 flex flex-wrap gap-2">
            {owned && game && (
              <button
                onClick={() => game.toggleCard(card.cardId)}
                disabled={!inDeck && deckFull}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold transition-all active:scale-95",
                  inDeck ? "gold-fill" : "glass-panel",
                  !inDeck && deckFull && "opacity-50",
                )}
              >
                <Layers className="h-3.5 w-3.5" />
                {inDeck ? "Remove from Deck" : deckFull ? "Deck full" : "Add to Deck"}
              </button>
            )}
            <button
              onClick={onClose}
              className="glass-panel flex-1 rounded-full px-4 py-2.5 text-xs font-semibold active:scale-95"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
  return typeof document === "undefined" ? overlay : createPortal(overlay, document.body);
}
