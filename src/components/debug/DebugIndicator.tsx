import { Bug } from "lucide-react";
import { useDebug } from "@/hooks/useDebug";

/**
 * Discreet indicator shown while Debug Mode is on. Never rendered for normal
 * players and never a full-screen layer — it only owns its own pixels.
 */
export function DebugIndicator() {
  const { debugMode, panelOpen, setPanelOpen, locationOverride, toast } = useDebug();
  if (!debugMode || panelOpen) return null;

  return (
    // z-30 keeps the badge under the Adventure drawer (z-40) so it can never
    // cover the drawer handle or its tab rail, while staying visible on the AR view.
    <div className="pointer-events-none fixed top-[calc(max(0.5rem,env(safe-area-inset-top))+3rem)] left-2 z-30 flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => setPanelOpen(true)}
        className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-destructive/20 px-2.5 py-1 ring-1 ring-destructive/50 backdrop-blur-md active:scale-95"
      >
        <Bug className="h-3 w-3 text-destructive" />
        <span className="text-[9px] font-semibold tracking-[0.16em] text-destructive uppercase">
          Debug Mode Active
        </span>
      </button>
      {locationOverride && (
        <span className="pointer-events-none rounded-full bg-background/80 px-2 py-0.5 text-[9px] font-semibold text-muted-foreground backdrop-blur-md">
          Location override · {locationOverride}
        </span>
      )}
      {toast && (
        <span className="pointer-events-none rounded-full bg-background/85 px-2 py-0.5 text-[9px] font-semibold text-primary backdrop-blur-md">
          {toast}
        </span>
      )}
    </div>
  );
}
