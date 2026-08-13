import { HelpCircle, X } from "lucide-react";
import { useState } from "react";
import { GameModal } from "@/components/ui/GameModal";
import { cn } from "@/lib/utils";

const GUIDES = {
  Chrome: [
    "Tap the lock / sliders icon left of the address bar.",
    "Open \u201cPermissions\u201d or \u201cSite settings\u201d.",
    "Set Camera to \u201cAllow\u201d.",
    "Reload the page and tap Start AR Scan again.",
  ],
  Safari: [
    "Open Settings \u2192 Safari \u2192 Camera (iOS) or Safari \u2192 Settings \u2192 Websites (Mac).",
    "Find this site in the list.",
    "Choose \u201cAllow\u201d, then return here.",
    "Reload the page and tap Start AR Scan again.",
  ],
  Firefox: [
    "Tap the lock icon next to the address bar.",
    "Choose \u201cClear permission\u201d or \u201cConnection secure \u2192 More information\u201d.",
    "Set Use the Camera to \u201cAllow\u201d.",
    "Reload the page and tap Start AR Scan again.",
  ],
} as const;

type Browser = keyof typeof GUIDES;

/** Step-by-step guide for re-granting a previously blocked camera. */
export function CameraHelpModal({ onClose }: { onClose: () => void }) {
  const [browser, setBrowser] = useState<Browser>("Chrome");

  return (
    <GameModal label="Camera permission help" onClose={onClose} panelClassName="max-w-sm">
      <div className="glass-strong w-full rounded-3xl p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-display gold-text flex items-center gap-2 text-lg">
            <HelpCircle className="h-4 w-4 text-primary" /> Unblock the camera
          </p>
          <button onClick={onClose} aria-label="Close camera help" className="glass-panel rounded-full p-1.5">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          {(Object.keys(GUIDES) as Browser[]).map((b) => (
            <button
              key={b}
              onClick={() => setBrowser(b)}
              className={cn(
                "flex-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold active:scale-95",
                browser === b ? "gold-fill" : "glass-panel text-muted-foreground",
              )}
            >
              {b}
            </button>
          ))}
        </div>

        <ol className="mt-4 space-y-2.5">
          {GUIDES[browser].map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted/50 text-[10px] font-bold text-primary">
                {i + 1}
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </GameModal>
  );
}
