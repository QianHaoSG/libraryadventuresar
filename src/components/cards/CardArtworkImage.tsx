import { useState } from "react";
import { cn } from "@/lib/utils";
import type { KnowledgeCard } from "@/lib/knowledgeCards";
import { cardArtwork } from "@/lib/cardArtwork";

/**
 * Renders the optional generated illustration for a Knowledge Card.
 * Artwork is resolved by `cardId` from the single CARD_ARTWORK map,
 * falling back to any `card.artwork.image` already on the card.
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
  const [failed, setFailed] = useState(false);
  const art = cardArtwork(card.cardId);
  const src = art?.image ?? card.artwork?.image;
  if (!src || failed) return null;
  return (
    <img
      src={src}
      alt={art?.alt ?? card.artwork?.alt ?? `${card.cardName} card artwork`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("absolute inset-0 h-full w-full object-cover", className)}
    />
  );
}

/** True when the card has a generated illustration. */
export function hasCardImage(card: KnowledgeCard) {
  return Boolean(cardArtwork(card.cardId)?.image ?? card.artwork?.image);
}
