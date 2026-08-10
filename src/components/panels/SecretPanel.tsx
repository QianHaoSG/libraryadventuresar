import { Eye, Sparkles, Stamp } from "lucide-react";
import { useSecretQuest } from "@/hooks/useSecretQuest";
import { RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import {
  SECRET_CARD,
  SECRET_COMPANION,
  SECRET_GUARDIAN,
  SECRET_TITLE,
  SECRET_TRAIL,
} from "@/lib/game/secretQuest";
import { cn } from "@/lib/utils";

/** Only mounted by the drawer once the questline has awoken. */
export function SecretPanel() {
  const { store, clue, progress, whisper, rewardState } = useSecretQuest();
  const done = store.stage === "complete";

  return (
    <div className="space-y-4 pb-4">
      <SectionTitle
        title={done ? "The Hidden Library" : "Something is Listening"}
        hint={done ? "Complete" : `${progress.solved}/${progress.total} clues`}
      />

      <RuneCard glow className="secret-ring">
        <p className="secret-text font-display text-base leading-relaxed">
          {done ? SECRET_GUARDIAN.defeatLine : (clue?.riddle ?? whisper)}
        </p>
      </RuneCard>

      <div className="space-y-2">
        {SECRET_TRAIL.map((step, i) => {
          const solved = i < store.solved.length;
          const active = i === store.solved.length && !done;
          return (
            <div
              key={step.library}
              className={cn(
                "glass-panel flex items-center gap-3 rounded-2xl px-4 py-3 transition-all duration-300",
                active && "secret-ring",
                !solved && !active && "opacity-45",
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                  solved ? "gold-fill" : "bg-muted text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {solved || done ? step.library : active ? step.library : "???"}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {solved ? step.resolution : active ? "Go there." : "Not yet revealed."}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {done && (
        <>
          <SectionTitle title="Spoils of the Unwritten" />
          <div className="grid grid-cols-2 gap-2">
            <StatPill
              label={rewardState.companion ? "Companion · Unlocked" : "Companion · Pending"}
              value={SECRET_COMPANION.name}
            />
            <StatPill
              label={rewardState.card ? "Card · In collection" : "Card · Pending"}
              value={SECRET_CARD.cardName}
            />
            <StatPill
              label={rewardState.title ? "Title · Equipped" : "Title · Pending"}
              value={SECRET_TITLE}
            />
            <StatPill
              label={
                rewardState.guardianDefeated
                  ? "Guardian · Defeated"
                  : rewardState.guardian
                    ? "Guardian · Unlocked in Battle"
                    : "Guardian · Pending"
              }
              value={SECRET_GUARDIAN.name}
            />
          </div>

          <RuneCard glow className="secret-ring flex items-center gap-3">
            <span className="animate-aura grid h-12 w-12 shrink-0 place-items-center rounded-full"
              style={{ background: "var(--gradient-secret)" }}>
              <Stamp className="h-5 w-5 text-primary-foreground" />
            </span>
            <div className="min-w-0">
              <p className="secret-text font-display text-base">Seal of the Unwritten</p>
              <p className="text-[11px] text-muted-foreground">
                Animated passport stamp · granted once, kept forever.
              </p>
            </div>
            <Sparkles className="ml-auto h-4 w-4 shrink-0 text-[var(--arcane)]" />
          </RuneCard>
        </>
      )}

      {!done && (
        <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <Eye className="h-3.5 w-3.5" /> Visit the libraries in the order the whispers give you.
        </p>
      )}
    </div>
  );
}
