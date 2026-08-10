import { useEffect, useMemo, useState } from "react";
import { Check, Coins, Eye, Lock, ShoppingBag, Sparkles, UserRound } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useGame } from "@/hooks/useGame";
import { QuestButton, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import { ExplorerProfile } from "@/components/panels/ProfilePanel";
import { KnowledgeCardView } from "@/components/cards/KnowledgeCardView";
import { AvatarFrame, PlayerTitleTag } from "@/components/cosmetics/CosmeticVisuals";
import { COSMETIC_KINDS, cosmeticsOfKind, type Cosmetic, type CosmeticKind } from "@/lib/game/shop";
import { cosmeticTier, skinStyle, TIER_LABEL } from "@/lib/game/cosmetics";
import { cn } from "@/lib/utils";

function CosmeticTile({
  cosmetic,
  owned,
  equipped,
  previewing,
  affordable,
  onBuy,
  onEquip,
  onPreview,
}: {
  cosmetic: Cosmetic;
  owned: boolean;
  equipped: boolean;
  previewing: boolean;
  affordable: boolean;
  onBuy: () => void;
  onEquip: () => void;
  onPreview: () => void;
}) {
  const tier = cosmeticTier(cosmetic);
  return (
    <RuneCard className={cn(previewing && "rune-ring")}>
      <div className="flex items-start gap-3">
        <button
          onClick={onPreview}
          aria-label={`Preview ${cosmetic.name}`}
          className="h-12 w-12 shrink-0 rounded-xl transition-transform active:scale-95"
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
          <p className="text-[9px] tracking-[0.14em] text-muted-foreground uppercase">
            {TIER_LABEL[tier]}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {cosmetic.description}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
            <button
              onClick={onPreview}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase transition-all active:scale-95"
              aria-label={`Preview ${cosmetic.name}`}
            >
              <Eye className="h-3 w-3" /> Preview
            </button>
          </div>
        </div>
      </div>
    </RuneCard>
  );
}

/** Live preview — never equips anything, it only shows what EQUIP would do. */
function PreviewStage({ cosmetic }: { cosmetic: Cosmetic }) {
  const { collection } = useGame();
  const sampleCard = collection[0] ?? null;
  const skin = skinStyle(cosmetic);

  if (cosmetic.kind === "sleeve") {
    return sampleCard ? (
      <KnowledgeCardView card={sampleCard} compact sleeve={cosmetic} />
    ) : (
      <p className="text-[11px] text-muted-foreground">Collect a card to preview sleeves.</p>
    );
  }

  if (cosmetic.kind === "companion-skin") {
    return (
      <div className="flex items-center gap-3">
        <span
          className="relative grid h-16 w-16 place-items-center overflow-hidden rounded-full ring-2"
          style={{ background: "var(--gradient-forest)", ["--tw-ring-color" as string]: skin.ring }}
        >
          <Sparkles className="h-6 w-6 text-primary" />
          {skin.tint && (
            <span
              aria-hidden
              className="absolute inset-0 rounded-full mix-blend-overlay"
              style={{ background: skin.tint, opacity: skin.tintOpacity }}
            />
          )}
        </span>
        <p className="text-[11px] text-muted-foreground">
          Your active companion keeps its name and abilities — only the coat changes.
        </p>
      </div>
    );
  }

  if (cosmetic.kind === "achievement-frame") {
    return (
      <div className="flex items-center gap-3">
        <AvatarFrame cosmetic={cosmetic} size={56} radius={16}>
          <UserRound className="h-6 w-6 text-primary" />
        </AvatarFrame>
        <p className="text-[11px] text-muted-foreground">Frames your unlocked achievement badges.</p>
      </div>
    );
  }

  return (
    <ExplorerProfile
      compact
      previewBanner={cosmetic.kind === "banner" ? cosmetic : undefined}
      previewFrame={cosmetic.kind === "frame" ? cosmetic : undefined}
      previewTitle={cosmetic.kind === "title" ? cosmetic : undefined}
      previewBackground={cosmetic.kind === "background" ? cosmetic : undefined}
    />
  );
}

export function ShopPanel() {
  const { profile } = usePlayer();
  const { shop, purchase, equip, equipped } = useGame();
  const [kind, setKind] = useState<CosmeticKind>("banner");
  const [notice, setNotice] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const items = useMemo(() => cosmeticsOfKind(kind, shop.owned), [kind, shop.owned]);
  const coins = profile?.coins ?? 0;

  // Preview follows the open category, starting from what is already equipped.
  useEffect(() => setPreviewId(null), [kind]);
  const preview = useMemo(
    () => items.find((c) => c.id === previewId) ?? equipped(kind),
    [items, previewId, equipped, kind],
  );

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

      {/* Live preview — updates on selection, equips nothing until EQUIP. */}
      <RuneCard>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Preview · {preview.name}
          </p>
          {equipped(kind).id === preview.id ? (
            <span className="text-[9px] tracking-[0.14em] text-primary uppercase">Equipped</span>
          ) : (
            <PlayerTitleTag cosmetic={preview} className="max-w-[45%]" />
          )}
        </div>
        <PreviewStage cosmetic={preview} />
        {shop.owned.includes(preview.id) && equipped(kind).id !== preview.id && (
          <div className="mt-2.5">
            <QuestButton
              onClick={() => {
                equip(preview.id);
                setNotice(`${preview.name} equipped.`);
              }}
            >
              Equip {preview.name}
            </QuestButton>
          </div>
        )}
      </RuneCard>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {items.map((c) => (
          <CosmeticTile
            key={c.id}
            cosmetic={c}
            owned={shop.owned.includes(c.id)}
            equipped={equipped(c.kind).id === c.id}
            previewing={preview.id === c.id}
            affordable={coins >= c.price}
            onBuy={() => {
              const res = purchase(c.id);
              setPreviewId(c.id);
              setNotice(res.ok ? `${c.name} acquired.` : (res.reason ?? "Purchase failed."));
            }}
            onEquip={() => {
              equip(c.id);
              setPreviewId(c.id);
              setNotice(`${c.name} equipped.`);
            }}
            onPreview={() => setPreviewId(c.id)}
          />
        ))}
      </div>
    </div>
  );
}
