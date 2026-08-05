import { MapPin, Shield, Sparkles } from "lucide-react";
import { useLibrary } from "@/hooks/useLibrary";
import { companionForLibrary } from "@/lib/companions";
import { QuestButton } from "@/components/ar/Primitives";

/** Full-screen animated library discovery popup + floating notification. */
export function LibraryDiscovery() {
  const { discovery, confirmDiscovery, notice } = useLibrary();

  return (
    <>
      {discovery && (
        <div className="pointer-events-auto absolute inset-0 z-50 grid place-items-center px-6">
          <div className="absolute inset-0 animate-[fade-in_400ms_ease-out] bg-background/70 backdrop-blur-[3px]" />
          <div className="animate-rise-in glass-strong rune-ring relative w-full max-w-sm overflow-hidden rounded-3xl p-6 text-center">
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full opacity-40 blur-3xl"
              style={{ background: "var(--gradient-gold)" }}
            />
            <Divider />
            <span
              className="animate-pulse-glow mx-auto mt-4 grid h-16 w-16 place-items-center rounded-full"
              style={{ background: "var(--gradient-gold)" }}
            >
              <MapPin className="h-8 w-8 text-primary-foreground" />
            </span>

            <h2 className="gold-text font-display mt-4 text-2xl leading-tight">
              {discovery.name}
            </h2>
            <p className="mt-1 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              {discovery.theme}
            </p>

            <div className="mt-4 space-y-2 text-sm">
              <p className="flex items-center justify-center gap-2 text-muted-foreground">
                <Shield className="h-4 w-4 text-primary" /> Knowledge Guardian
              </p>
              <p className="gold-text font-semibold">{discovery.guardianName}</p>
              <p className="flex items-center justify-center gap-2 pt-2 text-muted-foreground">
                <Sparkles className="h-4 w-4 text-primary" /> New Companion Discovered
              </p>
              <p className="gold-text font-semibold">
                {companionForLibrary(discovery.name).name}
              </p>
            </div>

            <Divider className="mt-5" />

            <div className="mt-5">
              <QuestButton onClick={confirmDiscovery}>Enter the Library</QuestButton>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="pointer-events-none absolute inset-x-0 top-[38%] z-50 flex justify-center px-6">
          <div className="animate-rise-in glass-strong rounded-full px-5 py-2.5">
            <p className="gold-text text-sm font-semibold">{notice}</p>
          </div>
        </div>
      )}
    </>
  );
}

function Divider({ className }: { className?: string }) {
  return (
    <div
      className={className}
      style={{
        height: 2,
        background: "linear-gradient(90deg, transparent, var(--gold), transparent)",
        opacity: 0.7,
      }}
    />
  );
}
