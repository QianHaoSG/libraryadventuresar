import { useEffect, useRef, useState } from "react";
import {
  Backpack,
  ChevronUp,
  BookOpen,
  Compass,
  Layers,
  Map as MapIcon,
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
import { useSecretQuest } from "@/hooks/useSecretQuest";
import { useChrome } from "@/hooks/useChrome";
import { Eye } from "lucide-react";

const TABS = [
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


const HANDLE_HEIGHT = 40; // drag handle + label
const MIN_COLLAPSED = 100;
const EXPANDED_RATIO = 0.82;
/** Fully hidden: only the slim grab pill floats over the AR view. */
const HIDDEN_HEIGHT = 48;

export function AdventureDrawer() {
  const [maxHeight, setMaxHeight] = useState(620);
  const [collapsed, setCollapsed] = useState(MIN_COLLAPSED);
  const [height, setHeight] = useState(MIN_COLLAPSED);
  const [dragging, setDragging] = useState(false);
  const [tab, setTab] = useState<TabId>("explore");
  const { visible: secretVisible } = useSecretQuest();
  const { setHidden: setChromeHidden, setDrawerOpen } = useChrome();
  const tabs = secretVisible ? [...TABS, SECRET_TAB] : TABS;
  const startRef = useRef<{ y: number; h: number } | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);

  // The rail wraps on narrow screens — keep the collapsed drawer tall enough
  // to always show every tab, whatever the display size is.
  useEffect(() => {
    const measure = () => {
      setMaxHeight(Math.round(window.innerHeight * EXPANDED_RATIO));
      const rail = railRef.current?.offsetHeight ?? 0;
      setCollapsed(Math.max(MIN_COLLAPSED, HANDLE_HEIGHT + rail + 8));
    };
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && railRef.current) ro.observe(railRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);

  // Keep the closed drawer snapped to the measured collapsed height.
  useEffect(() => {
    setHeight((h) => (h > MIN_COLLAPSED + 40 ? h : h <= HIDDEN_HEIGHT + 4 ? h : collapsed));
  }, [collapsed]);

  const open = height > collapsed + 40;
  const hiddenMode = height <= HIDDEN_HEIGHT + 4;

  // Everything else on screen fades out while the drawer is tucked away.
  useEffect(() => {
    setChromeHidden(hiddenMode);
  }, [hiddenMode, setChromeHidden]);

  // Let the top HUD step aside while the drawer covers the screen.
  useEffect(() => {
    setDrawerOpen(open);
  }, [open, setDrawerOpen]);

  // Let the top HUD step aside while the drawer covers the screen.
  useEffect(() => {
    setDrawerOpen(open);
  }, [open, setDrawerOpen]);

  const onPointerDown = (e: React.PointerEvent) => {
    startRef.current = { y: e.clientY, h: height };
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!startRef.current) return;
    const delta = startRef.current.y - e.clientY;
    setHeight(Math.min(maxHeight, Math.max(HIDDEN_HEIGHT, startRef.current.h + delta)));
  };

  /** Snap to the nearest of the three resting heights. */
  const snap = (h: number) => {
    const points: number[] = [HIDDEN_HEIGHT, collapsed, maxHeight];
    return points.reduce((best, p) => (Math.abs(p - h) < Math.abs(best - h) ? p : best), HIDDEN_HEIGHT);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const start = startRef.current;
    if (!start) return;
    startRef.current = null;
    setDragging(false);
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    const delta = start.y - e.clientY; // + = dragged up
    if (Math.abs(delta) < 8) {
      // treat as a tap: hidden -> menu, menu -> open, open -> menu
      setHeight(start.h <= HIDDEN_HEIGHT + 4 ? collapsed : start.h > collapsed + 40 ? collapsed : maxHeight);
      return;
    }
    setHeight(snap(height));
  };

  const toggle = () =>
    setHeight((h) => (h <= HIDDEN_HEIGHT + 4 ? collapsed : h > collapsed + 40 ? collapsed : maxHeight));

  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 z-30 flex flex-col overflow-hidden rounded-t-[28px]",
        hiddenMode ? "bg-transparent" : "glass-strong",
      )}
      style={{
        height,
        transition: dragging ? "none" : "height 380ms cubic-bezier(0.22, 1, 0.28, 1)",
        touchAction: "none",
      }}
    >
      {/* Drag handle */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={cn(
          "shrink-0 cursor-grab px-4 pt-2.5 pb-1 active:cursor-grabbing",
          hiddenMode &&
            "glass-strong mx-auto mb-[max(0.5rem,env(safe-area-inset-bottom))] flex w-auto items-center gap-2 rounded-full px-4 py-2 shadow-[var(--glow-gold)]",
        )}
        role="button"
        tabIndex={0}
        aria-label={
          hiddenMode ? "Show adventure menu" : open ? "Collapse adventure menu" : "Expand adventure menu"
        }
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && toggle()}
      >
        {hiddenMode ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 animate-bounce text-primary" />
            <span className="text-[10px] font-semibold tracking-[0.22em] text-primary uppercase">
              Menu
            </span>
            <ChevronUp className="h-3.5 w-3.5 animate-bounce text-primary" />
          </>
        ) : (
          <>
            <div className="mx-auto h-1.5 w-14 rounded-full bg-primary/70" />
            <p className="mt-1.5 text-center text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
              {open ? "Drag down to close" : "Drag down to hide · up to open"}
            </p>
          </>
        )}
      </div>




      {/* Tab rail — always visible, stretches with the viewport */}
      <div ref={railRef} className={cn("shrink-0 px-3 pb-2", hiddenMode && "pointer-events-none opacity-0")}>
        <div className="grid w-full gap-1.5 [grid-template-columns:repeat(auto-fit,minmax(64px,1fr))]">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id && open;
            return (
              <button
                key={id}
                onClick={() => {
                  setTab(id);
                  if (!open) setHeight(maxHeight);
                }}
                className={cn(
                  "flex w-full min-w-0 flex-col items-center gap-1 rounded-2xl px-1.5 py-2 transition-all duration-250 active:scale-95",
                  active
                    ? "gold-fill shadow-[var(--glow-gold)]"
                    : "glass-panel text-muted-foreground",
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
      <div className="scroll-hidden min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {open && (
          <div key={tab} className="animate-rise-in mx-auto w-full max-w-3xl">
            {tab === "explore" && <ExplorePanel />}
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

    </div>
  );
}
