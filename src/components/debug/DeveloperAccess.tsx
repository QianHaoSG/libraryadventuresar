import { useState } from "react";
import { useDebug } from "@/hooks/useDebug";
import { QuestButton, RuneCard } from "@/components/ar/Primitives";

/**
 * Discreet developer entry point at the very bottom of Settings.
 * This is a local development convenience for testing, not authentication.
 */
export function DeveloperAccess() {
  const { debugMode, unlock, setPanelOpen, exitDebugMode } = useDebug();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (unlock(code)) {
      setCode("");
      setError(null);
      return;
    }
    setError("Invalid access code.");
  };

  return (
    <div className="pt-2 opacity-70">
      <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
        Developer Access
      </p>
      <RuneCard>
        {debugMode ? (
          <>
            <p className="text-[11px] font-semibold text-destructive">DEBUG MODE ACTIVE</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <QuestButton variant="gold" onClick={() => setPanelOpen(true)}>
                Open Debug Panel
              </QuestButton>
              <QuestButton variant="forest" onClick={exitDebugMode}>
                Exit Debug Mode
              </QuestButton>
            </div>
          </>
        ) : (
          <>
            <p className="text-[11px] text-muted-foreground">
              Enter the developer access code to enable testing tools on this device.
            </p>
            <form
              className="mt-2 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <input
                type="password"
                autoComplete="off"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError(null);
                }}
                placeholder="Access code"
                aria-label="Developer access code"
                className="min-w-0 flex-1 rounded-lg bg-background/70 px-2.5 py-1.5 text-[11px] text-foreground ring-1 ring-border/60 outline-none"
              />
              <QuestButton variant="forest" onClick={submit}>
                Unlock
              </QuestButton>
            </form>
            {error && <p className="mt-2 text-[11px] text-destructive">{error}</p>}
          </>
        )}
      </RuneCard>
    </div>
  );
}
