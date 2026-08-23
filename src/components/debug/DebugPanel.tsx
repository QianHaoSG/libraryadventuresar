import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useLibrary } from "@/hooks/useLibrary";
import { useGame } from "@/hooks/useGame";
import { useSecretQuest } from "@/hooks/useSecretQuest";
import { useDebug } from "@/hooks/useDebug";
import { RANKS, rankFor } from "@/lib/profile";
import { LIBRARY_DEFS } from "@/lib/libraries";
import { COMPANION_DEFS } from "@/lib/companions";
import { CARD_CATALOGUE } from "@/lib/knowledgeCards";
import {
  companionLibraryFor,
  companionNameForLibrary,
  debugAddDuplicates,
  debugAddLibraryReputation,
  debugClearCompletedBooks,
  debugCompleteCurrentSecretStage,
  debugCompletedBookCount,
  debugDefeatAllGuardians,
  debugDefeatGuardian,
  debugGiveAllGuardianCards,
  debugGiveAllNormalCards,
  debugGiveAllSecretCards,
  debugGiveCard,
  debugGiveGuardianCard,
  debugGiveLibraryCards,
  debugGiveRandomCard,
  debugMarkTestBookCompleted,
  debugMaxCompanionFriendship,
  debugResetAchievements,
  debugResetEntireSave,
  debugResetSecretQuest,
  debugSetCardLevel,
  debugSetLibraryReputation,
  debugSetSecretStage,
  debugUnlockAllAchievements,
  debugUnlockAllCompanions,
  debugUnlockAllLibraries,
  debugUnlockGuardian,
  debugUnlockSecretQuest,
  DEBUG_TEST_BOOK,
  SECRET_STAGE_OPTIONS,
} from "@/lib/game/debug";
import { GameModal } from "@/components/ui/GameModal";
import { cn } from "@/lib/utils";

/* ------------------------------ small pieces ------------------------------ */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass-panel rounded-2xl p-3">
      <p className="text-[10px] font-semibold tracking-[0.18em] text-primary uppercase">{title}</p>
      <div className="mt-2.5 space-y-2">{children}</div>
    </section>
  );
}

function Btn({
  children,
  onClick,
  tone = "default",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all active:scale-95 disabled:pointer-events-none disabled:opacity-50",
        tone === "danger"
          ? "bg-destructive/20 text-destructive ring-1 ring-destructive/40"
          : "glass-panel text-foreground/85 ring-1 ring-border/60",
      )}
    >
      {children}
    </button>
  );
}

function Row({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-1.5", className)}>{children}</div>;
}

const inputCls =
  "min-w-0 flex-1 rounded-lg bg-background/70 px-2 py-1.5 text-[11px] text-foreground ring-1 ring-border/60 outline-none focus:ring-primary/50";

const MAX_DEBUG_NUMBER = 10_000_000_000;

function parseDebugInt(
  value: string,
  { min = 0, max = MAX_DEBUG_NUMBER }: { min?: number; max?: number } = {},
): number | null {
  if (value === "") return null;
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function NumericInput({
  value,
  onChange,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === "") {
          onChange("");
          return;
        }
        const digits = raw.replace(/\D/g, "");
        if (digits.length > String(MAX_DEBUG_NUMBER).length) return;
        onChange(digits);
      }}
      className={cn(inputCls, className)}
    />
  );
}

function Preset({ value, onClick }: { value: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-panel rounded-md px-2 py-1 text-[10px] font-semibold ring-1 ring-border/60 active:scale-95"
    >
      +{value}
    </button>
  );
}

/* -------------------------------- the panel ------------------------------- */

export function DebugPanel() {
  const { panelOpen, setPanelOpen, exitDebugMode, locationOverride, simulateLibrary, resetDebugChanges, refreshAll, say, toast } =
    useDebug();
  const { profile, update, gainXp, gainCoins } = usePlayer();
  const { currentLibrary } = useLibrary();
  const { collection } = useGame();
  const { store: secretStore, reloadStore: reloadSecret } = useSecretQuest();

  const [xpAmount, setXpAmount] = useState("100");
  const [coinAmount, setCoinAmount] = useState("100");
  const [cardId, setCardId] = useState(CARD_CATALOGUE[0]?.cardId ?? "");
  const [dupCount, setDupCount] = useState("3");
  const [cardLevel, setCardLevelInput] = useState("5");
  const [repLibrary, setRepLibrary] = useState(LIBRARY_DEFS[0]?.name ?? "");
  const [repAmount, setRepAmount] = useState("200");
  const [companionId, setCompanionId] = useState(COMPANION_DEFS[0]?.id ?? "");
  const [guardianLibrary, setGuardianLibrary] = useState(LIBRARY_DEFS[0]?.name ?? "");
  const [wipeStep, setWipeStep] = useState(0);

  const libraryName = currentLibrary?.name ?? profile?.currentLibrary ?? LIBRARY_DEFS[0]!.name;
  const ownedCount = useMemo(
    () => collection.filter((c) => c.collectionStatus !== "unowned").length,
    [collection],
  );

  if (!panelOpen || typeof document === "undefined") return null;

  const after = (message: string) => {
    refreshAll();
    say(message);
  };

  const xpValue = parseDebugInt(xpAmount);
  const coinValue = parseDebugInt(coinAmount);
  const repValue = parseDebugInt(repAmount);
  const dupValue = parseDebugInt(dupCount, { min: 1 });
  const levelValue = parseDebugInt(cardLevel, { min: 1, max: 9 });

  // Uses the shared GameModal surface: scroll lock, Escape close, background
  // blocking and portalling are all handled there — no second modal system.
  return (
    <GameModal
      label="Developer debug panel"
      onClose={() => setPanelOpen(false)}
      className="px-0 py-0"
      panelClassName="my-0 h-[100dvh] max-w-none"
    >
    <div className="flex h-full flex-col bg-background/95 backdrop-blur-md">
      <header className="flex items-center justify-between gap-3 border-b border-border/60 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-destructive uppercase">
            Debug Mode Active
          </p>
          <p className="truncate text-sm font-semibold">Developer Debug Panel</p>
        </div>
        <button
          type="button"
          onClick={() => setPanelOpen(false)}
          aria-label="Close debug panel"
          className="glass-panel rounded-full p-2 active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      {toast && (
        <p
          role="status"
          aria-live="polite"
          className="border-b border-border/50 bg-primary/10 px-4 py-2 text-[11px] font-semibold text-primary"
        >
          {toast}
        </p>
      )}



      <div
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))]"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <p className="text-[11px] text-muted-foreground">
          Session-only developer tools. Current library:{" "}
          <span className="text-foreground">{libraryName}</span> · Cards owned {ownedCount}/
          {CARD_CATALOGUE.length}
        </p>

        {/* -------------------------------- player ------------------------------- */}
        <Section title="Player">
          <Row>
            <NumericInput
              value={xpAmount}
              onChange={setXpAmount}
              ariaLabel="XP amount"
            />
            <Btn
              disabled={xpValue === null}
              onClick={() => {
                if (xpValue == null) return;
                gainXp(xpValue);
                say(`+${xpValue} XP`);
              }}
            >
              Add XP
            </Btn>
            <Btn
              onClick={() => {
                update((p) => ({ ...p, xp: 0, rank: RANKS[0]!.title }));
                say("XP reset");
              }}
            >
              Reset XP
            </Btn>
          </Row>
          <Row className="gap-1">
            <span className="text-[10px] text-muted-foreground">Quick:</span>
            {[100, 500, 1000].map((v) => (
              <Preset key={v} value={v} onClick={() => { gainXp(v); say(`+${v} XP`); }} />
            ))}
          </Row>
          <Row>
            <NumericInput
              value={coinAmount}
              onChange={setCoinAmount}
              ariaLabel="Coin amount"
            />
            <Btn
              disabled={coinValue === null}
              onClick={() => {
                if (coinValue == null) return;
                gainCoins(coinValue);
                say(`+${coinValue} coins`);
              }}
            >
              Add Coins
            </Btn>
            <Btn onClick={() => { update((p) => ({ ...p, coins: 0 })); say("Coins reset"); }}>
              Reset Coins
            </Btn>
          </Row>
          <Row className="gap-1">
            <span className="text-[10px] text-muted-foreground">Quick:</span>
            {[100, 500, 1000].map((v) => (
              <Preset key={v} value={v} onClick={() => { gainCoins(v); say(`+${v} coins`); }} />
            ))}
          </Row>
          <div>
            <p className="mb-1 text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Set Explorer Rank
            </p>
            <Row>
              {RANKS.map((r) => (
                <button
                  key={r.title}
                  type="button"
                  onClick={() => {
                    update((p) => ({ ...p, xp: r.minXp, rank: rankFor(r.minXp).title }));
                    say(`Rank set: ${r.title}`);
                  }}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all active:scale-95",
                    profile?.rank === r.title ? "gold-fill" : "glass-panel text-muted-foreground",
                  )}
                >
                  {r.title}
                </button>
              ))}
            </Row>
          </div>
        </Section>

        {/* ------------------------------ knowledge cards ------------------------ */}
        <Section title="Knowledge Cards">
          <Row>
            <Btn onClick={() => { debugGiveAllNormalCards(); after("All normal cards granted"); }}>
              Give All Normal Cards
            </Btn>
            <Btn
              onClick={() => {
                debugGiveLibraryCards(libraryName);
                after(`Pack granted: ${libraryName}`);
              }}
            >
              Give All From Current Library
            </Btn>
            <Btn
              onClick={() => {
                const card = debugGiveRandomCard(libraryName);
                after(card ? `Granted ${card.cardName}` : "No card available");
              }}
            >
              Give Random Card
            </Btn>
          </Row>
          <Row>
            <Btn onClick={() => { debugGiveAllGuardianCards(); after("All Guardian cards granted"); }}>
              Give All Guardian Cards
            </Btn>
            <Btn onClick={() => { debugGiveAllSecretCards(); after("All Secret cards granted"); }}>
              Give All Secret Cards
            </Btn>
          </Row>
          <select
            className={cn(inputCls, "w-full")}
            value={cardId}
            onChange={(e) => setCardId(e.target.value)}
            aria-label="Specific card"
          >
            {CARD_CATALOGUE.map((c) => (
              <option key={c.cardId} value={c.cardId}>
                {c.cardCode ? `${c.cardCode} · ` : ""}
                {c.cardName} ({c.rarity})
              </option>
            ))}
          </select>
          <Row>
            <Btn onClick={() => { debugGiveCard(cardId); after("Card granted"); }}>Give Specific Card</Btn>
            <NumericInput
              className="w-14 flex-none"
              value={dupCount}
              onChange={setDupCount}
              ariaLabel="Duplicate count"
            />
            <Btn
              disabled={dupValue === null}
              onClick={() => {
                if (dupValue == null) return;
                debugAddDuplicates(cardId, dupValue);
                after("Duplicates added");
              }}
            >
              Add Duplicates
            </Btn>
            <NumericInput
              className="w-14 flex-none"
              value={cardLevel}
              onChange={setCardLevelInput}
              ariaLabel="Card level"
            />
            <Btn
              disabled={levelValue === null}
              onClick={() => {
                if (levelValue == null) return;
                debugSetCardLevel(cardId, levelValue);
                after("Card level set");
              }}
            >
              Set Card Level
            </Btn>
          </Row>
        </Section>

        {/* --------------------------------- libraries --------------------------- */}
        <Section title="Libraries">
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Simulate Library
          </p>
          <select
            className={cn(inputCls, "w-full")}
            value={locationOverride ?? ""}
            onChange={(e) => {
              const value = e.target.value || null;
              simulateLibrary(value);
              say(value ? `Simulating ${value}` : "Override removed");
            }}
            aria-label="Select library to simulate"
          >
            <option value="">No override (real GPS)</option>
            {LIBRARY_DEFS.map((l) => (
              <option key={l.id} value={l.name}>
                {l.name}
              </option>
            ))}
          </select>
          {locationOverride && (
            <div className="rounded-xl bg-destructive/15 px-3 py-2 ring-1 ring-destructive/40">
              <p className="text-[9px] font-semibold tracking-[0.2em] text-destructive uppercase">
                Debug Location Override
              </p>
              <p className="text-xs font-semibold">{locationOverride}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                Companion: {companionNameForLibrary(locationOverride)}
              </p>
            </div>
          )}
          <Row>
            <Btn onClick={() => { debugUnlockAllLibraries(); after("All libraries unlocked"); }}>
              Unlock All Libraries
            </Btn>
          </Row>
          <Row>
            <select
              className={cn(inputCls, "w-full")}
              value={repLibrary}
              onChange={(e) => setRepLibrary(e.target.value)}
              aria-label="Reputation library"
            >
              {LIBRARY_DEFS.map((l) => (
                <option key={l.id} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </Row>
          <Row>
            <NumericInput
              className="w-20 flex-none"
              value={repAmount}
              onChange={setRepAmount}
              ariaLabel="Reputation amount"
            />
            <Btn
              disabled={repValue === null}
              onClick={() => {
                if (repValue == null) return;
                debugAddLibraryReputation(repLibrary, repValue);
                after("Reputation added");
              }}
            >
              Add Reputation
            </Btn>
            <Btn
              disabled={repValue === null}
              onClick={() => {
                if (repValue == null) return;
                debugSetLibraryReputation(repLibrary, repValue);
                after("Reputation set");
              }}
            >
              Set Reputation
            </Btn>
          </Row>
          <Row className="gap-1">
            <span className="text-[10px] text-muted-foreground">Quick:</span>
            {[50, 200, 500].map((v) => (
              <Preset
                key={v}
                value={v}
                onClick={() => {
                  debugAddLibraryReputation(repLibrary, v);
                  after(`+${v} reputation`);
                }}
              />
            ))}
          </Row>
        </Section>

        {/* -------------------------------- companions --------------------------- */}
        <Section title="Companions">
          <Row>
            <Btn onClick={() => { debugUnlockAllCompanions(libraryName); after("All companions unlocked"); }}>
              Unlock All Companions
            </Btn>
            <Btn onClick={() => { debugMaxCompanionFriendship(libraryName); after("Friendship maxed"); }}>
              Max Companion Friendship
            </Btn>
          </Row>
          <select
            className={cn(inputCls, "w-full")}
            value={companionId}
            onChange={(e) => setCompanionId(e.target.value)}
            aria-label="Select companion"
          >
            {COMPANION_DEFS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.library}
              </option>
            ))}
          </select>
          <Row>
            <Btn
              onClick={() => {
                const lib = companionLibraryFor(companionId);
                if (!lib) return;
                simulateLibrary(lib);
                say(`Companion active: ${companionNameForLibrary(lib)}`);
              }}
            >
              Select Companion
            </Btn>
          </Row>
        </Section>

        {/* ------------------------------- achievements -------------------------- */}
        <Section title="Achievements">
          <Row>
            <Btn onClick={() => { debugUnlockAllAchievements(); after("All achievements unlocked"); }}>
              Unlock All Achievements
            </Btn>
            <Btn onClick={() => { debugResetAchievements(); after("Achievements reset"); }}>
              Reset Achievements
            </Btn>
          </Row>
        </Section>

        {/* ---------------------------------- books ------------------------------ */}
        <Section title="Books">
          <p className="text-[10px] text-muted-foreground">
            Completed books: {debugCompletedBookCount()} · Test ISBN {DEBUG_TEST_BOOK.isbn}
          </p>
          <Row>
            <Btn onClick={() => { debugMarkTestBookCompleted(libraryName); after("Test book completed"); }}>
              Mark Test Book Completed
            </Btn>
            <Btn onClick={() => { debugClearCompletedBooks(); after("Completed books cleared"); }}>
              Clear Completed Books
            </Btn>
          </Row>
        </Section>

        {/* -------------------------------- guardian ----------------------------- */}
        <Section title="Guardian">
          <select
            className={cn(inputCls, "w-full")}
            value={guardianLibrary}
            onChange={(e) => setGuardianLibrary(e.target.value)}
            aria-label="Guardian library"
          >
            {LIBRARY_DEFS.map((l) => (
              <option key={l.id} value={l.name}>
                {l.guardianName} — {l.name}
              </option>
            ))}
          </select>
          <Row>
            <Btn onClick={() => { debugUnlockGuardian(guardianLibrary); after("Guardian unlocked"); }}>
              Unlock Guardian
            </Btn>
            <Btn onClick={() => { debugDefeatGuardian(guardianLibrary); after("Guardian marked defeated"); }}>
              Mark Guardian Defeated
            </Btn>
            <Btn
              onClick={() => {
                const card = debugGiveGuardianCard(guardianLibrary);
                after(card ? `Granted ${card.cardName}` : "No Guardian card");
              }}
            >
              Give Guardian Legendary Card
            </Btn>
            <Btn onClick={() => { debugDefeatAllGuardians(); after("All Guardians defeated"); }}>
              Defeat All Guardians
            </Btn>
          </Row>
        </Section>

        {/* ------------------------------ secret quest --------------------------- */}
        <Section title="Secret Quest">
          <p className="text-[10px] text-muted-foreground">
            Stage: <span className="text-foreground">{secretStore.stage}</span> · Clues solved{" "}
            {secretStore.solved.length}
          </p>
          <Row>
            <Btn onClick={() => { debugUnlockSecretQuest(); reloadSecret(); say("Secret Quest unlocked successfully."); }}>
              Unlock Secret Quest
            </Btn>
            <Btn
              tone="danger"
              onClick={() => { debugResetSecretQuest(); reloadSecret(); say("Secret Quest reset"); }}
            >
              Reset Secret Quest
            </Btn>
            <Btn
              onClick={() => {
                debugCompleteCurrentSecretStage();
                reloadSecret();
                say("Stage advanced");
              }}
            >
              Complete Current Stage
            </Btn>
          </Row>
          <div className="space-y-1.5">
            {SECRET_STAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  debugSetSecretStage(opt.id);
                  reloadSecret();
                  say(`Secret stage: ${opt.label}`);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] transition-all active:scale-[0.99]",
                  secretStore.stage === opt.id
                    ? "gold-fill font-semibold"
                    : "glass-panel text-muted-foreground ring-1 ring-border/60",
                )}
              >
                <span className="font-semibold">{opt.label}</span>
                <span className="text-[9px] opacity-80">{opt.detail}</span>
              </button>
            ))}
          </div>
        </Section>

        {/* --------------------------------- resets ------------------------------ */}
        <Section title="Reset & Exit">
          <Row>
            <Btn onClick={() => { resetDebugChanges(); refreshAll(); }}>Reset Debug Changes</Btn>
            <Btn onClick={exitDebugMode} tone="danger">
              Exit Debug Mode
            </Btn>
          </Row>
          <div className="rounded-xl bg-destructive/10 p-2.5 ring-1 ring-destructive/40">
            <p className="text-[11px] font-semibold text-destructive">
              WARNING: This will permanently delete all Libraries Adventure progress stored on this
              device.
            </p>
            {wipeStep === 0 && (
              <div className="mt-2">
                <Btn tone="danger" onClick={() => setWipeStep(1)}>
                  Reset Entire Save
                </Btn>
              </div>
            )}
            {wipeStep === 1 && (
              <div className="mt-2 space-y-2">
                <p className="text-[10px] text-muted-foreground">
                  Second confirmation required. This cannot be undone.
                </p>
                <Row>
                  <Btn
                    tone="danger"
                    onClick={() => {
                      debugResetEntireSave();
                      window.location.reload();
                    }}
                  >
                    Yes, delete everything
                  </Btn>
                  <Btn onClick={() => setWipeStep(0)}>Cancel</Btn>
                </Row>
              </div>
            )}
          </div>
        </Section>
      </div>
    </div>
    </GameModal>
  );
}
