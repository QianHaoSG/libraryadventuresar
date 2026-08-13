import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/** How many modals are currently mounted — the last one restores body scroll. */
let openModals = 0;

/**
 * The single popup surface for the whole game.
 *
 * Every overlay must go through this component so behaviour is identical:
 * portalled to <body> (never trapped inside the AR stage or the bottom sheet),
 * always above the drawer, blocks background clicks + scrolling, closes on
 * Escape and on backdrop tap when dismissible.
 */
export function GameModal({
  label,
  onClose,
  dismissible = true,
  align = "center",
  className,
  panelClassName,
  children,
}: {
  label: string;
  onClose?: (() => void) | undefined;
  /** When false, backdrop taps and Escape do nothing (forced flows). */
  dismissible?: boolean;
  align?: "center" | "bottom";
  className?: string;
  panelClassName?: string;
  children: ReactNode;
}) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !dismissible) return;
      e.stopPropagation();
      closeRef.current?.();
    };
    window.addEventListener("keydown", onKey);

    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevTouch = body.style.touchAction;
    openModals += 1;
    body.style.overflow = "hidden";
    body.style.touchAction = "none";

    return () => {
      window.removeEventListener("keydown", onKey);
      openModals = Math.max(0, openModals - 1);
      if (openModals === 0) {
        body.style.overflow = prevOverflow;
        body.style.touchAction = prevTouch;
      }
    };
  }, [dismissible]);

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      // pointerEvents is forced on: the bottom sheet can leave
      // `pointer-events: none` on <body> while it is being dragged.
      style={{ pointerEvents: "auto" }}
      className={cn(
        "fixed inset-0 z-[120] flex justify-center overscroll-contain bg-background/80 px-4 backdrop-blur-[5px]",
        align === "bottom" ? "items-end sm:items-center" : "items-center",
        className,
      )}
      onClick={() => dismissible && closeRef.current?.()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className={cn("animate-rise-in w-full max-w-md", panelClassName)}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );

  if (typeof document === "undefined") return overlay;
  return createPortal(overlay, document.body);
}
