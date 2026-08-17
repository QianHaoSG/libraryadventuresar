import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/** Stack of mounted modals — only the topmost reacts to Escape. */
const modalStack: symbol[] = [];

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
    const id = Symbol("modal");
    modalStack.push(id);

    /**
     * Escape is handled in the capture phase on `document` and stopped
     * immediately, so it never reaches the vaul drawer (which would otherwise
     * close the whole Adventure sheet along with the modal). Non-dismissible
     * modals still swallow the key so forced flows cannot be bypassed.
     */
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (modalStack[modalStack.length - 1] !== id) return;
      e.stopPropagation();
      e.stopImmediatePropagation();
      e.preventDefault();
      if (dismissible) closeRef.current?.();
    };
    // window is the first capture-phase target, so this runs before the
    // drawer's own capture listener on `document`.
    window.addEventListener("keydown", onKey, true);

    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevTouch = body.style.touchAction;
    body.style.overflow = "hidden";
    body.style.touchAction = "none";

    return () => {
      window.removeEventListener("keydown", onKey, true);
      const i = modalStack.indexOf(id);
      if (i >= 0) modalStack.splice(i, 1);
      if (modalStack.length === 0) {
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
        // Scrollable + safe-area padded so a tall panel's primary action can
        // never end up below the fold (or behind the bottom navigation).
        "fixed inset-0 z-[120] flex justify-center overflow-y-auto overscroll-contain bg-background/80 px-4 py-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-[5px]",
        align === "bottom" ? "items-end sm:items-center" : "items-center",
        className,
      )}
      onClick={() => dismissible && closeRef.current?.()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className={cn("animate-rise-in my-auto w-full max-w-md", panelClassName)}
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
