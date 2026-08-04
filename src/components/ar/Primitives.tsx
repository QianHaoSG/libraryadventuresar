import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function RuneCard({
  children,
  className,
  glow,
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div
      className={cn(
        "glass-panel rounded-2xl p-4 transition-transform duration-300 active:scale-[0.98]",
        glow && "rune-ring",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="gold-text text-lg font-semibold tracking-wide">{title}</h2>
      {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function StatPill({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="glass-panel rounded-xl px-3 py-2">
      <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

export function Meter({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        className="shimmer h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${pct}%`, background: "var(--gradient-gold)" }}
      />
    </div>
  );
}

export function QuestButton({
  children,
  onClick,
  variant = "gold",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "gold" | "forest";
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all duration-200 active:scale-95",
        variant === "gold"
          ? "gold-fill hover:brightness-110"
          : "border border-border text-foreground hover:brightness-125",
      )}
      style={variant === "forest" ? { background: "var(--gradient-forest)" } : undefined}
    >
      {children}
    </button>
  );
}
