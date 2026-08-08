import { BookOpen, Gem, Sparkles } from "lucide-react";

/**
 * Fallback "virtual library" scene used whenever a real camera is not
 * available, so desktop players still get an explorable AR-style world.
 */
export function VirtualLibraryViewer() {
  const shelves = Array.from({ length: 5 }, (_, i) => i);
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(120% 90% at 50% 15%, color-mix(in oklab, var(--primary) 14%, transparent), transparent 65%), var(--gradient-forest)",
      }}
      role="img"
      aria-label="Virtual 3D library hall shown because no camera is available"
    >
      {/* perspective floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/2"
        style={{
          background:
            "repeating-linear-gradient(to bottom, oklch(0.3 0.03 58 / 55%) 0 2px, transparent 2px 26px)",
          transform: "perspective(340px) rotateX(62deg)",
          transformOrigin: "bottom",
        }}
      />
      {/* shelves receding into the hall */}
      {shelves.map((i) => {
        const scale = 1 - i * 0.14;
        return (
          <div
            key={i}
            className="absolute left-1/2 -translate-x-1/2 rounded-lg border border-primary/25"
            style={{
              bottom: `${24 + i * 9}%`,
              width: `${72 * scale}%`,
              height: `${18 * scale}%`,
              background: "oklch(0.24 0.035 58 / 70%)",
              boxShadow: "inset 0 0 24px oklch(0.88 0.09 88 / 12%)",
            }}
          />
        );
      })}

      <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center gap-8">
        {[BookOpen, Gem, Sparkles].map((Icon, i) => (
          <span
            key={i}
            className="animate-float-soft grid h-12 w-12 place-items-center rounded-full"
            style={{ background: "var(--gradient-gold)", animationDelay: `${i * 0.7}s` }}
          >
            <Icon className="h-5 w-5 text-primary-foreground" />
          </span>
        ))}
      </div>
    </div>
  );
}
