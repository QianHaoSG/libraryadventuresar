import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type ChromeValue = {
  /** When true every UI overlay hides so the AR camera is unobstructed. */
  hidden: boolean;
  setHidden: (v: boolean) => void;
  toggleHidden: () => void;
};

const ChromeContext = createContext<ChromeValue | null>(null);

export function ChromeProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const toggleHidden = useCallback(() => setHidden((h) => !h), []);
  const value = useMemo(() => ({ hidden, setHidden, toggleHidden }), [hidden, toggleHidden]);
  return <ChromeContext.Provider value={value}>{children}</ChromeContext.Provider>;
}

export function useChrome(): ChromeValue {
  return (
    useContext(ChromeContext) ?? {
      hidden: false,
      setHidden: () => {},
      toggleHidden: () => {},
    }
  );
}
