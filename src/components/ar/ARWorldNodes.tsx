import { useState } from "react";
import { BookMarked, Gem, Sparkles } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useLibrary } from "@/hooks/useLibrary";
import { emitCompanionEvent, type CompanionEvent } from "@/lib/companions";

type Node = {
  id: string;
  label: string;
  reward: { xp: number; coins: number };
  pos: { left: string; top: string };
  icon: typeof Gem;
  event: CompanionEvent["type"];
};

const NODES: Node[] = [
  { id: "n1", label: "Rune Chest", reward: { xp: 15, coins: 20 }, pos: { left: "16%", top: "38%" }, icon: Gem, event: "reward" },
  { id: "n2", label: "Lore Tome", reward: { xp: 25, coins: 5 }, pos: { left: "68%", top: "30%" }, icon: BookMarked, event: "card" },
  { id: "n3", label: "Story Spirit", reward: { xp: 20, coins: 12 }, pos: { left: "44%", top: "52%" }, icon: Sparkles, event: "guardian" },
];

export function ARWorldNodes() {
  const { gainXp, gainCoins } = usePlayer();
  const { daily, claimHiddenNode } = useLibrary();
  const [toast, setToast] = useState<string | null>(null);

  const claim = (n: Node) => {
    // Authoritative, persisted, one-off claim state lives in the quest store.
    if (!claimHiddenNode(n.id)) return;
    gainXp(n.reward.xp);
    gainCoins(n.reward.coins);
    emitCompanionEvent({ type: n.event, label: n.label } as CompanionEvent);
    setToast(`${n.label} claimed · +${n.reward.xp} XP`);
    setTimeout(() => setToast(null), 2200);
  };

  return (
    <div className="absolute inset-0 z-10">
      {NODES.filter((n) => !daily.hiddenNodes.includes(n.id)).map((n, i) => {
        const Icon = n.icon;
        return (
          <button
            key={n.id}
            onClick={() => claim(n)}
            style={{ left: n.pos.left, top: n.pos.top, animationDelay: `${i * 0.6}s` }}
            className="animate-float-soft absolute -translate-x-1/2 -translate-y-1/2"
            aria-label={`Claim ${n.label}`}
          >
            <span
              className="animate-pulse-glow grid h-16 w-16 place-items-center rounded-full"
              style={{ background: "var(--gradient-gold)" }}
            >
              <Icon className="h-7 w-7 text-primary-foreground" />
            </span>
            <span className="glass-strong mt-2 block rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide">
              {n.label}
            </span>
          </button>
        );
      })}

      {toast && (
        <div className="animate-rise-in glass-strong pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 rounded-full px-5 py-2.5">
          <p className="gold-text text-sm font-semibold">{toast}</p>
        </div>
      )}
    </div>
  );
}
