import { useMemo } from "react";
import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { useGameSafe } from "@/hooks/useGame";
import { equippedCosmetic, type Cosmetic, type CosmeticKind } from "@/lib/game/shop";
import {
  bannerStyle,
  defaultCosmetic,
  frameStyle,
  sleeveStyle,
  type SleeveStyle,
} from "@/lib/game/cosmetics";
import { cn } from "@/lib/utils";

export type EquippedCosmetics = {
  banner: Cosmetic;
  frame: Cosmetic;
  title: Cosmetic;
  sleeve: Cosmetic;
  skin: Cosmetic;
  background: Cosmetic;
  achievementFrame: Cosmetic;
};

/**
 * Single source of truth for what the player currently has equipped.
 * Falls back to the catalogue defaults when rendered outside the game provider
 * so shared views (cards, avatars) never crash.
 */
export function useCosmetics(): EquippedCosmetics {
  const game = useGameSafe();
  const shop = game?.shop ?? null;

  return useMemo(() => {
    const get = (kind: CosmeticKind) =>
      shop ? equippedCosmetic(shop, kind) : defaultCosmetic(kind);
    return {
      banner: get("banner"),
      frame: get("frame"),
      title: get("title"),
      sleeve: get("sleeve"),
      skin: get("companion-skin"),
      background: get("background"),
      achievementFrame: get("achievement-frame"),
    };
  }, [shop]);
}

/* ------------------------------ avatar frame ------------------------------ */

/** Renders the equipped (or previewed) avatar border around any avatar content. */
export function AvatarFrame({
  cosmetic,
  size = 64,
  radius = 18,
  className,
  children,
}: {
  cosmetic?: Cosmetic | undefined;
  size?: number;
  radius?: number;
  className?: string;
  children: ReactNode;
}) {
  const equipped = useCosmetics();
  const active = cosmetic ?? equipped.frame;
  const style = frameStyle(active);

  return (
    <span
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size, borderRadius: radius }}
    >
      {style.halo && (
        <span
          aria-hidden
          className="cosmetic-halo absolute -inset-[3px]"
          style={{ borderRadius: radius + 3, background: style.halo }}
        />
      )}
      <span
        className={cn("relative grid h-full w-full place-items-center", style.pulse && "animate-pulse-glow")}
        style={{
          borderRadius: radius,
          background: style.background,
          boxShadow: style.glow,
          padding: style.pad,
        }}
      >
        <span
          className="grid h-full w-full place-items-center overflow-hidden"
          style={{ borderRadius: Math.max(4, radius - style.pad), background: "var(--card)" }}
        >
          {children}
        </span>
      </span>
      {style.sparkle && (
        <Sparkles
          aria-hidden
          className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 text-primary"
          style={{ filter: "drop-shadow(0 0 4px var(--gold))" }}
        />
      )}
    </span>
  );
}

/* ------------------------------ profile banner ---------------------------- */

/** The banner surface that sits behind the avatar, name, rank and title. */
export function BannerSurface({
  cosmetic,
  className,
  children,
}: {
  cosmetic?: Cosmetic | undefined;
  className?: string;
  children: ReactNode;
}) {
  const equipped = useCosmetics();
  const style = bannerStyle(cosmetic ?? equipped.banner);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <span aria-hidden className="absolute inset-0" style={{ background: style.background }} />
      <span aria-hidden className="absolute inset-0" style={{ background: style.veil }} />
      <span
        aria-hidden
        className="absolute inset-0"
        style={{ boxShadow: `inset 0 0 0 1px ${style.accent}` , borderRadius: "inherit" }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}

/* ------------------------------- player title ----------------------------- */

export function PlayerTitleTag({
  cosmetic,
  className,
}: {
  cosmetic?: Cosmetic | undefined;
  className?: string;
}) {
  const equipped = useCosmetics();
  const title = cosmetic ?? equipped.title;
  return (
    <span
      className={cn(
        "gold-text truncate text-[11px] font-semibold tracking-[0.08em] italic",
        className,
      )}
    >
      “{title.name}”
    </span>
  );
}

/* ------------------------------- card sleeve ------------------------------ */

/** Cosmetic-only layer painted behind Knowledge Card content. */
export function CardSleeveLayer({
  cosmetic,
  radius = "1rem",
}: {
  cosmetic?: Cosmetic | undefined;
  radius?: string;
}) {
  const equipped = useCosmetics();
  const style: SleeveStyle = sleeveStyle(cosmetic ?? equipped.sleeve);
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: style.background, opacity: style.opacity, borderRadius: radius }}
      />
      {style.shimmer && (
        <span
          aria-hidden
          className="shimmer pointer-events-none absolute inset-0 opacity-70"
          style={{ borderRadius: radius }}
        />
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: style.shimmer
            ? `inset 0 0 0 1px ${style.ring}, inset 0 0 22px -6px ${style.ring}`
            : `inset 0 0 0 1px ${style.ring}`,
          borderRadius: radius,
        }}
      />
    </>
  );
}

/* --------------------------- achievement frames --------------------------- */

/**
 * Displays an unlocked achievement inside the equipped achievement frame.
 * Purely cosmetic — it never changes achievement state.
 */
export function AchievementFrame({
  cosmetic,
  className,
  children,
}: {
  cosmetic?: Cosmetic | undefined;
  className?: string;
  children: ReactNode;
}) {
  const equipped = useCosmetics();
  const active = cosmetic ?? equipped.achievementFrame;
  const style = frameStyle(active);

  return (
    <div className={cn("relative", className)}>
      {style.halo && (
        <span
          aria-hidden
          className="cosmetic-halo absolute -inset-[3px] rounded-[calc(1rem+3px)]"
          style={{ background: style.halo }}
        />
      )}
      <div
        className={cn("relative rounded-2xl", style.pulse && "animate-pulse-glow")}
        style={{ background: style.background, boxShadow: style.glow, padding: style.pad }}
      >
        <div className="overflow-hidden rounded-[calc(1rem-2px)] bg-card">{children}</div>
      </div>
      {style.sparkle && (
        <Sparkles
          aria-hidden
          className="absolute -top-1.5 -right-1.5 h-4 w-4 text-primary"
          style={{ filter: "drop-shadow(0 0 5px var(--gold))" }}
        />
      )}
    </div>
  );
}
