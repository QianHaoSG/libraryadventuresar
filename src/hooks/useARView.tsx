import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type ARViewValue = {
  open: boolean;
  openAR: () => void;
  closeAR: () => void;
};

const ARViewContext = createContext<ARViewValue | null>(null);

export function ARViewProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const openAR = useCallback(() => setOpen(true), []);
  const closeAR = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ open, openAR, closeAR }), [open, openAR, closeAR]);
  return <ARViewContext.Provider value={value}>{children}</ARViewContext.Provider>;
}

export function useARView(): ARViewValue {
  return useContext(ARViewContext) ?? { open: false, openAR: () => {}, closeAR: () => {} };
}
