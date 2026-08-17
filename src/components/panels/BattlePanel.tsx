import { useEffect, useMemo, useState } from "react";
import { Shield, Swords, Heart } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useGame } from "@/hooks/useGame";
import { useLibrary } from "@/hooks/useLibrary";
import { KnowledgeCardView } from "@/components/cards/KnowledgeCardView";
import { Meter, QuestButton, RuneCard, SectionTitle } from "@/components/ar/Primitives";
import {
  answerQuestion,
  battleRewards,
  cardDamage,
  guardianForLibrary,
  startBattle,
  secretTrialGuardian,
  SECRET_GUARDIAN,
  SECRET_GUARDIAN_ID,
  type BattleState,
} from "@/lib/game/guardians";
import { useSecretQuest } from "@/hooks/useSecretQuest";
import { useAudio } from "@/hooks/useAudio";
import { grantSecretRewards } from "@/lib/game/secretRewards";
import { SECRET_GUARDIAN_CARD_ID, type KnowledgeCard } from "@/lib/knowledgeCards";
import { packGuardianCard } from "@/lib/cardPacks";
import { cn } from "@/lib/utils";

/** Local id for the temporary Secret Questline encounter (not a guardian). */
const TRIAL_TARGET = "secret-trial";

export function BattlePanel() {
  const { profile, gainXp, gainCoins } = usePlayer();
  const { notify, awardCard } = useLibrary();
  const { deckStats, recordEvent, battles, logBattle } = useGame();
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [pickedCard, setPickedCard] = useState<KnowledgeCard | null>(null);
  const [rewarded, setRewarded] = useState(false);
  // Feedback for the question just answered is shown before the next one.
  const [showFeedback, setShowFeedback] = useState(false);

  const { store: secretStore, atClueLibrary, solveCurrentClue } = useSecretQuest();
  const { setBattleActive, play, stop } = useAudio();
  const secretUnlocked = secretStore.stage === "complete";
  const [targetId, setTargetId] = useState<string | null>(null);

  /* Battle score follows the single battle source of truth — normal Guardians,
     the Secret Guardian and Secret Trials all flow through `battle`. */
  const inBattle = battle?.status === "active";
  useEffect(() => {
    setBattleActive(!!inBattle);
    return () => setBattleActive(false);
  }, [inBattle, setBattleActive]);

  /* Outcome stings follow the result screen: leaving it cuts them short. */
  const outcome = battle && battle.status !== "active" && !showFeedback ? battle.status : null;
  useEffect(() => {
    if (!outcome) return;
    play(outcome === "won" ? "victory" : "lose");
    return () => {
      stop("victory");
      stop("lose");
    };
  }, [outcome, play, stop]);

  const library = profile?.currentLibrary ?? "";
  const libraryGuardian = useMemo(() => guardianForLibrary(library), [library]);
  const isSecret = targetId === SECRET_GUARDIAN_ID && secretUnlocked;
  const isTrial = targetId === TRIAL_TARGET && atClueLibrary;
  const guardian = isSecret ? SECRET_GUARDIAN : libraryGuardian;
  /** During a trial the live battle carries the temporarily enhanced stats. */
  const shown = battle?.guardian ?? guardian;
  const record = battles.byGuardian[guardian.id];

  const begin = () => {
    if (!deckStats.isComplete) return;
    play("click");
    setBattle(startBattle(guardian, deckStats.cards, { secretTrial: isTrial }));
    setPickedCard(deckStats.cards[0] ?? null);
    setRewarded(false);
    setShowFeedback(false);
  };

  const finish = (state: BattleState) => {
    if (rewarded) return;
    setRewarded(true);
    if (state.secretTrial) {
      // Secret Questline trial: gating only — no XP, coins, reputation or drops.
      if (state.status === "won") {
        solveCurrentClue();
        notify("The seam of light opens");
      } else {
        notify("The Guardian Endures");
      }
      return;
    }
    const reward = battleRewards(state);
    gainXp(reward.xp);
    gainCoins(reward.coins);
    recordEvent(library, { type: "reputation", amount: reward.reputation });
    if (state.status === "won") {
      if (isSecret) {
        // The Secret Guardian's unique trophy — same card store, duplicate-safe.
        awardCard(SECRET_GUARDIAN_CARD_ID);
        // Idempotent: re-grants nothing the player already owns.
        grantSecretRewards(profile?.explorerName ?? "Explorer");
      } else {
        recordEvent(library, { type: "guardian-defeated" });
        // The Guardian Legendary card exists only here — never in book rewards.
        const legendary = packGuardianCard(library);
        if (legendary) awardCard(legendary.cardId);
      }
    }
    logBattle(guardian.id, state.status === "won");
    notify(state.status === "won" ? "Guardian Defeated" : "The Guardian Endures");
  };

  const answer = (choiceIndex: number) => {
    if (!battle || !pickedCard) return;
    const next = answerQuestion(battle, pickedCard, choiceIndex);
    setBattle(next);
    setPickedCard(next.deck[next.index % next.deck.length] ?? null);
    setShowFeedback(true);
    if (next.status !== "active") finish(next);
  };

  const question = battle?.questions[battle.index] ?? null;

  return (
    <div className="space-y-4">
      <SectionTitle
        title={isTrial ? "Secret Quest Encounter" : "Guardian Battle"}
        hint={isSecret ? SECRET_GUARDIAN.library : library}
      />

      {atClueLibrary && !battle && (
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setTargetId(null)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
              !isTrial ? "gold-fill" : "glass-panel text-muted-foreground",
            )}
          >
            Normal battle
          </button>
          <button
            onClick={() => setTargetId(TRIAL_TARGET)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
              isTrial ? "gold-fill" : "glass-panel text-muted-foreground",
            )}
          >
            Secret Quest encounter
          </button>
        </div>
      )}

      {secretUnlocked && !battle && (
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setTargetId(null)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
              !isSecret ? "gold-fill" : "glass-panel text-muted-foreground",
            )}
          >
            {libraryGuardian.name}
          </button>
          <button
            onClick={() => setTargetId(SECRET_GUARDIAN_ID)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
              isSecret ? "gold-fill" : "glass-panel text-muted-foreground",
            )}
          >
            {SECRET_GUARDIAN.name}
          </button>
        </div>
      )}

      <RuneCard glow>
        {(isTrial || battle?.secretTrial) && (
          <p className="secret-text mb-2 text-[10px] font-semibold tracking-[0.28em] uppercase">
            Secret Quest Encounter · Enhanced Guardian
          </p>
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display gold-text text-lg">{shown.name}</p>
            <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {shown.theme} · Weak to {shown.weakness}
            </p>
          </div>
          <Shield className="h-6 w-6 shrink-0 text-primary" />
        </div>
        {record && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            {record.wins} {record.wins === 1 ? "victory" : "victories"} ·{" "}
            {record.losses} {record.losses === 1 ? "defeat" : "defeats"}
          </p>
        )}

        {battle ? (
          <div className="mt-3 space-y-2">
            <div>
              <p className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground uppercase">
                <span>Guardian</span>
                <span className="tabular-nums">
                  {battle.guardianHp}/{battle.guardian.maxHp}
                </span>
              </p>
              <Meter value={battle.guardianHp} max={battle.guardian.maxHp} />
            </div>
            <div>
              <p className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground uppercase">
                <span className="flex items-center gap-1">
                  <Heart className="h-3 w-3" /> Resolve
                </span>
                <span className="tabular-nums">{battle.playerHp}/100</span>
              </p>
              <Meter value={battle.playerHp} max={100} />
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            {isTrial ? secretTrialGuardian(guardian).intro : guardian.intro}
          </p>
        )}

        {!battle && (
          <div className="mt-3">
            {deckStats.isComplete ? (
              <QuestButton onClick={begin}>
                <span className="flex items-center gap-1.5">
                  <Swords className="h-3.5 w-3.5" /> Challenge the Guardian
                </span>
              </QuestButton>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Build a full Knowledge Deck ({deckStats.slotsLeft} slots left) in the Deck tab to
                challenge this Guardian.
              </p>
            )}
          </div>
        )}
      </RuneCard>

      {battle && battle.status === "active" && question && !showFeedback && (
        <>
          <SectionTitle title="Choose your card" hint={`Round ${battle.index + 1}/${battle.questions.length}`} />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {battle.deck.map((card) => {
              const { damage, matched } = cardDamage(card, battle.guardian);
              return (
                <KnowledgeCardView
                  key={card.cardId}
                  card={card}
                  compact
                  selected={pickedCard?.cardId === card.cardId}
                  badge={`${damage}${matched ? " ★" : ""}`}
                  onClick={() => setPickedCard(card)}
                />
              );
            })}
          </div>

          <RuneCard>
            <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {question.domain} · {question.category} · {question.difficultyLabel}
            </p>
            <p className="mt-1.5 text-sm font-semibold">{question.prompt}</p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {question.choices.map((choice, i) => (
                <button
                  key={choice}
                  onClick={() => answer(i)}
                  className="glass-panel w-full rounded-xl px-3 py-2.5 text-left text-sm transition-all active:scale-[0.98] hover:brightness-125"
                >
                  {choice}
                </button>
              ))}
            </div>
          </RuneCard>
        </>
      )}

      {battle?.feedback && showFeedback && (
        <RuneCard glow={battle.feedback.correct}>
          <p
            className={cn(
              "font-display text-lg",
              battle.feedback.correct ? "gold-text" : "text-[color:var(--ember)]",
            )}
          >
            {battle.feedback.correct ? "Correct!" : "Incorrect!"}
          </p>
          {!battle.feedback.correct && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Answer: {battle.feedback.answer}
            </p>
          )}
          <p className="mt-1.5 text-sm text-muted-foreground">{battle.feedback.explanation}</p>
          <div className="mt-3">
            <QuestButton onClick={() => setShowFeedback(false)}>
              {battle.status === "active"
                ? `Next question (${battle.index + 1}/${battle.questions.length})`
                : "Continue"}
            </QuestButton>
          </div>
        </RuneCard>
      )}

      {battle && battle.status !== "active" && !showFeedback && (
        <RuneCard glow={battle.status === "won"}>
          <p className="font-display gold-text text-lg">
            {battle.status === "won" ? "Victory!" : "The Guardian Holds"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {battle.correct}/{battle.questions.length} answered correctly.
          </p>
          {battle.secretTrial ? (
            <p className="mt-1 text-[11px] text-muted-foreground">
              A trial of the questline — no spoils are taken from this hall.
            </p>
          ) : (
          <p className="mt-1 text-[11px] text-primary">
            +{battleRewards(battle).xp} XP · +{battleRewards(battle).coins} coins · +
            {battleRewards(battle).reputation} reputation
          </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <QuestButton onClick={begin}>Fight again</QuestButton>
            <QuestButton variant="forest" onClick={() => setBattle(null)}>
              Leave the hall
            </QuestButton>
          </div>
        </RuneCard>
      )}

      {battle && battle.log.length > 0 && (
        <RuneCard>
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Battle log
          </p>
          <ul className="mt-2 space-y-1.5">
            {[...battle.log].reverse().map((entry, i) => (
              <li
                key={`${entry.id}-${i}`}
                className={cn(
                  "text-[11px]",
                  entry.kind === "hit"
                    ? "text-primary"
                    : entry.kind === "miss"
                      ? "text-[color:var(--ember)]"
                      : "text-muted-foreground",
                )}
              >
                {entry.text}
              </li>
            ))}
          </ul>
        </RuneCard>
      )}
    </div>
  );
}
