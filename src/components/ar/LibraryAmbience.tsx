import { useEffect, useMemo, useState } from "react";
import { BookOpen } from "lucide-react";
import { useLibrary } from "@/hooks/useLibrary";

/**
 * Library entry immersion — magic particles, floating books, the library title
 * animation, ambient lighting and the Guardian aura. Purely presentational and
 * self-cleaning, so it never competes with gameplay for frames.
 */
export function LibraryAmbience() {
  const { currentLibrary } = useLibrary();
  const [arrival, setArrival] = useState<string | null>(null);

  const name = currentLibrary?.name ?? null;

  useEffect(() => {
    if (!name) return;
    setArrival(name);
    const t = setTimeout(() => setArrival(null), 4200);
    return () => clearTimeout(t);
  }, [name]);

  const books = useMemo(() => Array.from({ length: 7 }, (_, i) => i), []);
  const sparks = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);

  if (!currentLibrary) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
      {/* Ambient lighting wash tinted by the library theme */}
      <div className="animate-ambient absolute inset-0" />

      {/* Guardian aura, low in the scene behind the companion */}
      <div
        className="animate-aura absolute bottom-[18%] left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: "var(--gradient-gold)", opacity: 0.16 }}
      />

      {arrival && (
        <>
          {/* Floating books */}
          {books.map((i) => (
            <BookOpen
              key={i}
              className="absolute h-5 w-5 text-[var(--gold-soft)]"
              style={{
                left: `${8 + i * 13}%`,
                bottom: "-8%",
                opacity: 0,
                animation: `book-float ${5 + (i % 4)}s ease-in-out ${i * 0.35}s 1 forwards`,
              }}
            />
          ))}

          {/* Magic particles */}
          {sparks.map((i) => (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                left: `${(i * 29) % 96}%`,
                bottom: "-4%",
                width: 3 + (i % 3) * 2,
                height: 3 + (i % 3) * 2,
                background: "var(--gold)",
                filter: "blur(1px)",
                animation: `drift-up ${4 + (i % 4)}s linear ${i * 0.2}s 1 both`,
              }}
            />
          ))}

          {/* Library title animation */}
          <div className="absolute inset-x-6 top-[30%] text-center">
            <p className="animate-title-in gold-text font-display text-2xl leading-tight">
              {currentLibrary.name}
            </p>
            <p
              className="animate-title-in mt-2 text-[10px] tracking-[0.3em] text-muted-foreground uppercase"
              style={{ animationDelay: "220ms" }}
            >
              {currentLibrary.theme}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
