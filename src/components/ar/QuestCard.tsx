import { BookOpen, Brain, Check, Map as MapIcon, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { QuestDef } from "@/lib/quests";
import { cn } from "@/lib/utils";

const ICONS: Record<QuestDef["icon"], LucideIcon> = {
  book: BookOpen,
  brain: Brain,
  sparkles: Sparkles,
  map: MapIcon,
};

/** Reusable RPG quest card. Used by the Adventure Panel and future systems. */
export function QuestCard({
  quest,
  done,
  onComplete,
}: {
  quest: QuestDef;
  done: boolean;
  onComplete: (id: string) => void;
}) {
  const Icon = ICONS[quest.icon];
  const r = quest.reward;
  return (
    <button
      onClick={() => !done && onComplete(quest.id)}
      disabled={done}
      className={cn(
        "glass-panel w-full rounded-2xl p-3 text-left transition-all duration-300 active:scale-[0.98]",
        done ? "opacity-60" : "rune-ring hover:brightness-110",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
          style={{ background: done ? "var(--gradient-forest)" : "var(--gradient-gold)" }}
        >
          {done ? (
            <Check className="h-5 w-5 text-primary-foreground" />
          ) : (
            <Icon className="h-5 w-5 text-primary-foreground" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{quest.title}</p>
          <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{quest.detail}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <RewardChip label={`${r.xp} XP`} />
            <RewardChip label={`${r.coins} coins`} />
            <RewardChip label={`+${r.friendship} bond`} />
            <RewardChip label={`+${r.reputation} rep`} />
            <RewardChip label={`+${r.guardian}% guardian`} />
          </div>
        </div>
      </div>
    </button>
  );
}

function RewardChip({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary">
      {label}
    </span>
  );
}
