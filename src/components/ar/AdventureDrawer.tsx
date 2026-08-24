import { useEffect, useState } from "react";
import { Drawer } from "vaul";
import {
  Backpack,
  ChevronUp,
  BookOpen,
  Compass,
  Eye,
  Layers,
  Map as MapIcon,
  MapPin,
  Settings as SettingsIcon,
  ShoppingBag,
  Sprout,
  Stamp,
  Swords,
  Trophy,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ExplorePanel, MapPanel, SettingsPanel } from "@/components/panels/Panels";
import { ProfilePanel } from "@/components/panels/ProfilePanel";
import { JournalPanel } from "@/components/panels/JournalPanel";
import { TreePanel } from "@/components/panels/TreePanel";
import { AchievementsPanel } from "@/components/panels/AchievementsPanel";
import { ShopPanel } from "@/components/panels/ShopPanel";
import { CollectionPanel } from "@/components/panels/CollectionPanel";
import { DeckPanel } from "@/components/panels/DeckPanel";
import { BattlePanel } from "@/components/panels/BattlePanel";
import { PassportPanel } from "@/components/panels/PassportPanel";
import { SecretPanel } from "@/components/panels/SecretPanel";
import { LocationPanel } from "@/components/panels/LocationPanel";
import { useSecretQuest } from "@/hooks/useSecretQuest";
import { useChrome } from "@/hooks/useChrome";
import { readSlot, writeSlot } from "@/lib/game/storage";

const TABS = [
  { id: "nearby", label: "Nearby", icon: MapPin },
  { id: "explore", label: "Explore", icon: Compass },
  { id: "collection", label: "Cards", icon: Backpack },
  { id: "deck", label: "Deck", icon: Layers },
  { id: "battle", label: "Battle", icon: Swords },
  { id: "passport", label: "Passport", icon: Stamp },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "tree", label: "Tree", icon: Sprout },
  { id: "map", label: "Map", icon: MapIcon },
  { id: "achievements", label: "Awards", icon: Trophy },
  { id: "shop", label: "Shop", icon: ShoppingBag },
  { id: "settings", label: "Settings", icon: SettingsIcon },
] as const;

/** Appended only once the Secret Questline has awoken. Never shown before. */
const SECRET_TAB = { id: "secret", label: "???", icon: Eye } as const;

type TabId = (typeof TABS)[number]["id"] | typeof SECRET_TAB.id;

const PEEK = "170px";
const FULL = 1;
type Snap = string | number | null;

/**
 * Touch-optimised bottom sheet (vaul) so native swipe / pull-to-refresh
 * gestures never fight a hand-rolled drag handler.
 */
export function AdventureDrawer() {
  const [open, setOpen] = useState(true);
  const [snap, setSnap] = useState<Snap>(PEEK);
  const [tab, setTab] = useState<TabId>("nearby");
  const { visible: secretVisible } = useSecretQuest();
  const { setDrawerOpen } = useChrome();
  const tabs = secretVisible ? [...TABS, SECRET_TAB] : TABS;

  const expanded = snap === FULL;

  /* Remember the last tab across refreshes. */
  useEffect(() => {
    const saved = readSlot<{ tab?: TabId }>("explorer", {}).tab;
    if (saved) setTab(saved);
  }, []);

  useEffect(() => {
    const prev = readSlot<Record<string, unknown>>("explorer", {});
    writeSlot("explorer", { ...prev, tab });
  }, [tab]);

  /* Hiding the sheet must never hide the rest of the AR chrome. */
  useEffect(() => setDrawerOpen(open && expanded), [open, expanded, setDrawerOpen]);

  /**
   * The bottom sheet is persistent navigation, NOT a modal. vaul still sets
   * `pointer-events: none` on <body> while the sheet is mounted/dragged, which
   * kills all interaction with the AR camera and the map behind it. True modals
   * (GameModal) block the background with their own backdrop, so we can safely
   * keep the body interactive at all times here.
   */
  useEffect(() => {
    const body = document.body;
    const unblock = () => {
      if (body.style.pointerEvents === "none") body.style.pointerEvents = "";
    };
    unblock();
    const observer = new MutationObserver(unblock);
    observer.observe(body, { attributes: true, attributeFilter: ["style"] });
    return () => {
      observer.disconnect();
      unblock();
    };
  }, []);

  return (
    <>
      {/* Restore pill when the sheet has been swiped away */}
      {!open && (
        <button
          onClick={() => {
            setSnap(PEEK);
            setOpen(true);
          }}
          className="animate-rise-in fixed inset-x-0 bottom-0 z-40 mx-auto mb-[max(0.75rem,env(safe-area-inset-bottom))] flex w-fit items-center gap-2 rounded-full bg-background/85 px-4 py-2 shadow-[var(--glow-gold)] backdrop-blur-md active:scale-95"
          aria-label="Show adventure menu"
        >
          <ChevronUp className="h-3.5 w-3.5 animate-bounce text-primary" />
          <span className="text-[10px] font-semibold tracking-[0.22em] text-primary uppercase">Menu</span>
          <ChevronUp className="h-3.5 w-3.5 animate-bounce text-primary" />
        </button>
      )}

      <Drawer.Root
        open={open}
        onOpenChange={setOpen}
        modal={false}
        snapPoints={[PEEK, FULL]}
        activeSnapPoint={snap}
        setActiveSnapPoint={setSnap}
        snapToSequentialPoint
        repositionInputs={false}
      >
        <Drawer.Portal>
          <Drawer.Content
            className="glass-strong fixed inset-x-0 bottom-0 z-40 flex h-[100dvh] flex-col rounded-t-[28px] outline-none"
            aria-describedby={undefined}
          >
            <Drawer.Title className="sr-only">Adventure menu</Drawer.Title>

            {/* Handle */}
            <div className="shrink-0 px-4 pt-2.5 pb-1">
              <div className="mx-auto h-1.5 w-14 rounded-full bg-primary/70" />
              <p className="mt-1.5 text-center text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
                {expanded ? "Swipe down to collapse" : "Swipe up to open · down to hide"}
              </p>
            </div>

            {/* Tab rail */}
            <div className="shrink-0 px-3 pb-2">
              <div
                className={cn(
                  "scroll-hidden grid w-full gap-1.5 overflow-y-auto overscroll-contain [grid-template-columns:repeat(auto-fit,minmax(64px,1fr))]",
                  // Collapsed the sheet only shows the peek strip, so the rail
                  // scrolls instead of rendering rows below the fold.
                  expanded ? "max-h-[30dvh]" : "max-h-[112px]",
                )}
              >
                {tabs.map(({ id, label, icon: Icon }) => {
                  const active = tab === id && expanded;
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        setTab(id);
                        setSnap(FULL);
                      }}
                      className={cn(
                        "flex w-full min-w-0 flex-col items-center gap-1 rounded-2xl px-1.5 py-2 transition-all duration-250 active:scale-95",
                        active ? "gold-fill shadow-[var(--glow-gold)]" : "glass-panel text-muted-foreground",
                        id === "secret" && !active && "secret-ring secret-text",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="w-full truncate text-center text-[10px] font-semibold tracking-wide">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panel content */}
            <div className="scroll-hidden min-h-0 flex-1 overscroll-contain overflow-y-auto px-4 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))]" style={{ WebkitOverflowScrolling: "touch" }}>
              {expanded && (
                <div key={tab} className="animate-rise-in mx-auto w-full max-w-3xl">
                  {tab === "nearby" && <LocationPanel />}
                  {tab === "explore" && <ExplorePanel onOpenCompanions={() => setTab("settings")} />}
                  {tab === "collection" && <CollectionPanel />}
                  {tab === "deck" && <DeckPanel />}
                  {tab === "battle" && <BattlePanel />}
                  {tab === "passport" && <PassportPanel />}
                  {tab === "profile" && <ProfilePanel />}
                  {tab === "journal" && <JournalPanel />}
                  {tab === "tree" && <TreePanel />}
                  {tab === "map" && <MapPanel />}
                  {tab === "achievements" && <AchievementsPanel />}
                  {tab === "shop" && <ShopPanel />}
                  {tab === "settings" && <SettingsPanel />}
                  {tab === "secret" && secretVisible && <SecretPanel />}
                </div>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}
