import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type ChromeValue = {
  /** When true every UI overlay hides so the AR camera is unobstructed. */
  hidden: boolean;
  setHidden: (v: boolean) => void;
  toggleHidden: () => void;
  /** True while the adventure drawer is expanded over the screen. */
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  /** True while the Library Adventure Mode panel is open. */
  adventureOpen: boolean;
  setAdventureOpen: (v: boolean) => void;
};

const ChromeContext = createContext<ChromeValue | null>(null);

export function ChromeProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adventureOpen, setAdventureOpen] = useState(false);
  const toggleHidden = useCallback(() => setHidden((h) => !h), []);
  const value = useMemo(
    () => ({ hidden, setHidden, toggleHidden, drawerOpen, setDrawerOpen, adventureOpen, setAdventureOpen }),
    [hidden, toggleHidden, drawerOpen, adventureOpen],
  );
  return <ChromeContext.Provider value={value}>{children}</ChromeContext.Provider>;
}

export function useChrome(): ChromeValue {
  return (
    useContext(ChromeContext) ?? {
      hidden: false,
      setHidden: () => {},
      toggleHidden: () => {},
      drawerOpen: false,
      setDrawerOpen: () => {},
      adventureOpen: false,
      setAdventureOpen: () => {},
    }
  );
}
