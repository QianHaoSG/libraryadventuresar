import { cn } from "@/lib/utils";
import type { KnowledgeCard } from "@/lib/knowledgeCards";

/**
 * Renders the optional generated illustration for a Knowledge Card.
 * Paths always come from `card.artwork.image` — never hardcoded here.
 * When no image exists this renders nothing so the existing
 * gradient/icon artwork keeps showing through.
 */
export function CardArtworkImage({
  card,
  className,
}: {
  card: KnowledgeCard;
  className?: string;
}) {
  const src = card.artwork?.image;
  if (!src) return null;
  return (
    <img
      src={src}
      alt={card.artwork.alt ?? `${card.cardName} card artwork`}
      loading="lazy"
      className={cn("absolute inset-0 h-full w-full object-cover", className)}
    />
  );
}

/** True when the card has a generated illustration. */
export function hasCardImage(card: KnowledgeCard) {
  return Boolean(card.artwork?.image);
}
