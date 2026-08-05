import { useMemo, useState } from "react";
import { Check, Coins, Lock, ShoppingBag } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useGame } from "@/hooks/useGame";
import { QuestButton, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import { COSMETIC_KINDS, cosmeticsOfKind, type Cosmetic, type CosmeticKind } from "@/lib/game/shop";
import { cn } from "@/lib/utils";

function CosmeticTile({
  cosmetic,
  owned,
  equipped,
  affordable,
  onBuy,
  onEquip,
}: {
  cosmetic: Cosmetic;
  owned: boolean;
  equipped: boolean;
  affordable: boolean;
  onBuy: () => void;
  onEquip: () => void;
}) {
  return (
    <RuneCard>
      <div className="flex items-start gap-3">
        <span
          className="h-12 w-12 shrink-0 rounded-xl"
          style={{ background: cosmetic.preview, boxShadow: `0 0 0 1px ${cosmetic.accent ?? "var(--border)"}` }}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-sm font-semibold">{cosmetic.name}</p>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] uppercase",
                equipped ? "gold-fill" : "glass-panel text-muted-foreground",
              )}
            >
              {equipped ? "Equipped" : owned ? "Owned" : `${cosmetic.price}c`}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {cosmetic.description}
          </p>
          <div className="mt-2.5">
            {owned ? (
              <QuestButton variant={equipped ? "gold" : "forest"} onClick={onEquip}>
                {equipped ? (
                  <span className="flex items-center justify-center gap-1.5">
                    <Check className="h-3.5 w-3.5" /> Equipped
                  </span>
                ) : (
                  "Equip"
                )}
              </QuestButton>
            ) : (
              <QuestButton variant={affordable ? "gold" : "forest"} onClick={onBuy}>
                <span className="flex items-center justify-center gap-1.5">
                  {affordable ? <Coins className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {affordable ? `Buy for ${cosmetic.price}` : "Not enough coins"}
                </span>
              </QuestButton>
            )}
          </div>
        </div>
      </div>
    </RuneCard>
  );
}

export function ShopPanel() {
  const { profile } = usePlayer();
  const { shop, purchase, equip, equipped } = useGame();
  const [kind, setKind] = useState<CosmeticKind>("banner");
  const [notice, setNotice] = useState<string | null>(null);

  const items = useMemo(() => cosmeticsOfKind(kind), [kind]);
  const coins = profile?.coins ?? 0;

  return (
    <div className="space-y-4">
      <SectionTitle title="Explorer Shop" hint={`${shop.owned.length} owned`} />

      <RuneCard glow>
        <div className="flex items-center gap-3">
          <span
            className="animate-pulse-glow grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
            style={{ background: "var(--gradient-gold)" }}
          >
            <ShoppingBag className="h-6 w-6 text-primary-foreground" />
          </span>
          <div className="min-w-0">
            <p className="font-display gold-text text-lg">The Gilded Stall</p>
            <p className="text-[11px] text-muted-foreground">
              Cosmetics only — nothing here changes how strong you are.
            </p>
          </div>
        </div>
      </RuneCard>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <StatPill label="Coins" value={coins} />
        <StatPill label="Cosmetics Owned" value={shop.owned.length} />
        <StatPill label="Equipped Title" value={equipped("title").name} />
      </div>

      {notice && (
        <RuneCard>
          <p className="text-[11px] text-primary">{notice}</p>
        </RuneCard>
      )}

      <div className="flex flex-wrap gap-2">
        {COSMETIC_KINDS.map((k) => (
          <button
            key={k.kind}
            onClick={() => setKind(k.kind)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
              kind === k.kind ? "gold-fill" : "glass-panel text-muted-foreground",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {items.map((c) => (
          <CosmeticTile
            key={c.id}
            cosmetic={c}
            owned={shop.owned.includes(c.id)}
            equipped={equipped(c.kind).id === c.id}
            affordable={coins >= c.price}
            onBuy={() => {
              const res = purchase(c.id);
              setNotice(res.ok ? `${c.name} acquired.` : (res.reason ?? "Purchase failed."));
            }}
            onEquip={() => {
              equip(c.id);
              setNotice(`${c.name} equipped.`);
            }}
          />
        ))}
      </div>
    </div>
  );
}
