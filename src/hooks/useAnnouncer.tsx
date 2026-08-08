import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type AnnounceValue = {
  message: string;
  announce: (message: string) => void;
};

const AnnounceContext = createContext<AnnounceValue | null>(null);

/** Screen-reader announcements for quests, proximity and checkpoints. */
export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");

  const announce = useCallback((next: string) => {
    // Re-assert identical strings so repeat alerts are still read out.
    setMessage((prev) => (prev === next ? `${next} ` : next));
  }, []);

  const value = useMemo(() => ({ message, announce }), [message, announce]);

  return (
    <AnnounceContext.Provider value={value}>
      {children}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {message}
      </div>
    </AnnounceContext.Provider>
  );
}

export function useAnnouncer(): AnnounceValue {
  return useContext(AnnounceContext) ?? { message: "", announce: () => {} };
}
