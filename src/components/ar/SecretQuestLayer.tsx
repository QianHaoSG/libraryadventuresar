import { useEffect, useState } from "react";
import { BookOpen, Eye, Sparkles } from "lucide-react";
import { useSecretQuest } from "@/hooks/useSecretQuest";
import { useAudio } from "@/hooks/useAudio";
import { QuestButton } from "@/components/ar/Primitives";
import { GameModal } from "@/components/ui/GameModal";
import {
  SECRET_CARD,
  SECRET_COMPANION,
  SECRET_GUARDIAN,
  SECRET_TITLE,
  SECRET_REWARD_COINS,
  SECRET_REWARD_XP,
} from "@/lib/game/secretQuest";
import { cn } from "@/lib/utils";

/**
 * The only place the Secret Questline is rendered in the AR world.
 * Renders nothing at all until the questline has awoken.
 */
export function SecretQuestLayer() {
  const { visible, store, whisper, clue, progress, nextWhisper, finishReveal } =
    useSecretQuest();
  const { setScene } = useAudio();
  const [clueOpen, setClueOpen] = useState(false);

  /* The questline owns the ambience while it is live; battle overrides it. */
  const secretActive = visible && store.stage !== "complete";
  useEffect(() => {
    setScene(secretActive ? "secret" : "explore");
  }, [secretActive, setScene]);

  if (!visible) return null;

  return (
    <>
      {/* Ambient dread — a faint violet breathing over the whole scene */}
      <div className="secret-veil pointer-events-none absolute inset-0 z-10" aria-hidden />

      {store.stage === "whispers" && (
        <button
          onClick={nextWhisper}
          className="animate-whisper-in pointer-events-auto absolute inset-x-6 top-[19%] z-40 text-center"
        >
          <p className="secret-text font-display text-lg leading-snug">{whisper}</p>
          <p className="mt-2 text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
            Listen again
          </p>
        </button>
      )}

      {store.stage === "trail" && clue && (
        <>
          <button
            onClick={() => setClueOpen(true)}
            aria-label="Follow the whisper"
            className="animate-pulse-glow pointer-events-auto absolute top-[19%] right-4 z-40 grid h-12 w-12 place-items-center rounded-full"
            style={{ background: "var(--gradient-secret)" }}
          >
            <Eye className="h-5 w-5 text-primary-foreground" />
          </button>

          {clueOpen && (
            <GameModal
              label="Secret questline clue"
              onClose={() => setClueOpen(false)}
              panelClassName="max-w-sm"
            >
              <div className="secret-ring glass-strong relative w-full rounded-3xl p-6">
                <p className="text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
                  Clue {progress.solved + 1} of {progress.total}
                </p>
                <p className="secret-text font-display mt-3 text-lg leading-relaxed">
                  {clue.riddle}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Reach that library and defeat its Guardian in the Battle tab — it will not step
                  aside as easily this time.
                </p>
                <div className="mt-5 flex items-center gap-1.5">
                  {Array.from({ length: progress.total }, (_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1.5 flex-1 rounded-full transition-all duration-500",
                        i < progress.solved ? "bg-[var(--arcane)]" : "bg-muted",
                      )}
                    />
                  ))}
                </div>
                <div className="mt-5 flex justify-end">
                  <QuestButton onClick={() => setClueOpen(false)}>Follow it</QuestButton>
                </div>
              </div>
            </GameModal>
          )}
        </>
      )}

      {store.stage === "reveal" && <Cinematic onDone={finishReveal} />}
    </>
  );
}

/** Cinematic transition into The Hidden Library, then the reward reveal. */
function Cinematic({ onDone }: { onDone: () => void }) {
  const [beat, setBeat] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    const a = setTimeout(() => setBeat(1), 2600);
    const b = setTimeout(() => setBeat(2), 6200);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);

  return (
    <div className="pointer-events-auto absolute inset-0 z-[60] overflow-hidden bg-background">
      <div className="animate-iris absolute inset-0" aria-hidden />

      {beat === 0 && (
        <div className="animate-whisper-in absolute inset-0 grid place-items-center px-8 text-center">
          <p className="secret-text font-display text-2xl leading-snug">
            The stair goes down further than the building goes.
          </p>
        </div>
      )}

      {beat === 1 && (
        <div className="animate-rise-in absolute inset-0 grid place-items-center px-8 text-center">
          <div>
            <span
              className="animate-aura mx-auto grid h-24 w-24 place-items-center rounded-full"
              style={{ background: "var(--gradient-secret)" }}
            >
              <BookOpen className="h-10 w-10 text-primary-foreground" />
            </span>
            <h2 className="secret-text font-display mt-6 text-3xl">The Hidden Library</h2>
            <p className="mt-3 text-sm text-muted-foreground">{SECRET_GUARDIAN.intro}</p>
            <p className="gold-text font-display mt-4 text-xl">{SECRET_GUARDIAN.name}</p>
          </div>
        </div>
      )}

      {beat === 2 && (
        <div className="animate-rise-in absolute inset-0 grid place-items-center overflow-y-auto px-6 py-10">
          <div className="w-full max-w-sm text-center">
            <p className="text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
              Secret Questline Complete
            </p>
            <h2 className="secret-text font-display mt-2 text-2xl">{SECRET_GUARDIAN.defeatLine}</h2>

            <div className="mt-6 space-y-2 text-left">
              <Reward label="Secret Companion" value={SECRET_COMPANION.name} />
              <Reward label="Secret Guardian Card" value={SECRET_CARD.cardName} />
              <Reward label="Exclusive Title" value={SECRET_TITLE} />
              <Reward label="Animated Passport Stamp" value="Seal of the Unwritten" />
              <Reward label="Achievement" value="The Room Between the Rooms" />
              <Reward
                label="Spoils"
                value={`${SECRET_REWARD_XP} XP · ${SECRET_REWARD_COINS} coins`}
              />
            </div>

            <div className="mt-7">
              <QuestButton onClick={onDone}>Close the door behind you</QuestButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Reward({ label, value }: { label: string; value: string }) {
  return (
    <div className="secret-ring glass-panel animate-rise-in flex items-center gap-3 rounded-2xl px-4 py-3">
      <Sparkles className="h-4 w-4 shrink-0 text-[var(--arcane)]" />
      <div className="min-w-0">
        <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
        <p className="truncate text-sm font-semibold text-foreground">{value}</p>
      </div>
    </div>
  );
}
