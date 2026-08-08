import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

type ARViewValue = {
  open: boolean;
  openAR: () => void;
  closeAR: () => void;
};

const ARViewContext = createContext<ARViewValue | null>(null);

const HISTORY_FLAG = "ar-view";

export function ARViewProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  /** True when we pushed a history entry for the AR view. */
  const pushed = useRef(false);

  const openAR = useCallback(() => {
    setOpen(true);
    if (typeof window !== "undefined" && !pushed.current) {
      window.history.pushState({ [HISTORY_FLAG]: true }, "");
      pushed.current = true;
    }
  }, []);

  const closeAR = useCallback(() => {
    setOpen(false);
    // Pop our own entry so the browser back stack stays clean.
    if (typeof window !== "undefined" && pushed.current) {
      pushed.current = false;
      window.history.back();
    }
  }, []);

  // Hardware / browser back closes AR instead of leaving the site.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPop = () => {
      pushed.current = false;
      setOpen(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const value = useMemo(() => ({ open, openAR, closeAR }), [open, openAR, closeAR]);
  return <ARViewContext.Provider value={value}>{children}</ARViewContext.Provider>;
}

export function useARView(): ARViewValue {
  return useContext(ARViewContext) ?? { open: false, openAR: () => {}, closeAR: () => {} };
}
