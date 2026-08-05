import { useMemo } from "react";
import { Layers, Wand2, Trash2 } from "lucide-react";
import { useGame } from "@/hooks/useGame";
import { KnowledgeCardView } from "@/components/cards/KnowledgeCardView";
import { Meter, QuestButton, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import { DECK_SIZE } from "@/lib/game/deck";
import { isOwned, sortCards } from "@/lib/game/collection";

export function DeckPanel() {
  const { collection, deck, deckStats, toggleCard, autoBuild, clearDeck } = useGame();

  const owned = useMemo(
    () => sortCards(collection.filter(isOwned), "rarity"),
    [collection],
  );

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Knowledge Deck"
        hint={`${deckStats.cards.length}/${DECK_SIZE} slots`}
      />

      <RuneCard glow={deckStats.isComplete}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <p className="text-sm font-semibold">
              {deckStats.isComplete ? "Battle ready" : `${deckStats.slotsLeft} slots remaining`}
            </p>
          </div>
          <span className="gold-text text-sm font-bold tabular-nums">{deckStats.totalPower}</span>
        </div>
        <div className="mt-3">
          <Meter value={deckStats.cards.length} max={DECK_SIZE} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <StatPill label="Avg. Power" value={deckStats.averagePower} />
          <StatPill label="Avg. Level" value={deckStats.averageLevel} />
        </div>
        {deckStats.domains.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {deckStats.domains.map((d) => (
              <span
                key={d.domain}
                className="glass-panel rounded-full px-2.5 py-1 text-[10px] text-muted-foreground"
              >
                {d.domain} ×{d.count}
              </span>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <QuestButton onClick={autoBuild}>
            <span className="flex items-center gap-1.5">
              <Wand2 className="h-3.5 w-3.5" /> Auto-build
            </span>
          </QuestButton>
          <QuestButton variant="forest" onClick={clearDeck}>
            <span className="flex items-center gap-1.5">
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </span>
          </QuestButton>
        </div>
      </RuneCard>

      {deckStats.abilities.length > 0 && (
        <RuneCard>
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Active passives
          </p>
          <ul className="mt-2 space-y-1.5">
            {deckStats.abilities.map((a, i) => (
              <li key={`${a.name}-${i}`} className="text-[11px] text-muted-foreground">
                <span className="text-primary">{a.name}</span> — {a.detail}
              </li>
            ))}
          </ul>
        </RuneCard>
      )}

      <SectionTitle title="Your Cards" hint={`${owned.length} owned`} />
      {owned.length === 0 ? (
        <RuneCard>
          <p className="text-sm text-muted-foreground">
            You own no cards yet. Scan a book or clear a quest to earn your first Knowledge Card.
          </p>
        </RuneCard>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {owned.map((card) => {
            const inDeck = deck.cardIds.includes(card.cardId);
            return (
              <KnowledgeCardView
                key={card.cardId}
                card={card}
                compact
                selected={inDeck}
                badge={inDeck ? "In deck" : undefined}
                onClick={() => toggleCard(card.cardId)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
