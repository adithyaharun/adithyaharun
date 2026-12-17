import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { setMuted, sfx } from "./sfx";
import { MOBILE } from "./viewport";

export type Phase = "title" | "intro" | "desk" | "screen" | "dossier";

type Game = {
  phase: Phase;
  setPhase: (phase: Phase) => void;
  screenOn: boolean;
  setScreenOn: (on: boolean) => void;
  booted: boolean;
  setBooted: (booted: boolean) => void;
  poweredOn: boolean;
  setPoweredOn: (on: boolean) => void;
  lampOn: boolean;
  toggleLamp: () => void;
  muted: boolean;
  toggleMuted: () => void;
};

const GameContext = createContext<Game | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("title");
  const [screenOn, setScreenOn] = useState(false);
  const [booted, setBooted] = useState(false);
  const [poweredOn, setPoweredOn] = useState(MOBILE);
  const [lampOn, setLampOn] = useState(true);
  const [muted, setMutedState] = useState(false);

  const toggleLamp = useCallback(() => {
    sfx.tap();
    setLampOn((v) => !v);
  }, []);

  const toggleMuted = useCallback(() => {
    const next = !muted;
    if (next) sfx.speaker(false);
    setMuted(next);
    setMutedState(next);
    if (!next) sfx.speaker(true);
  }, [muted]);

  const value = useMemo(
    () => ({ phase, setPhase, screenOn, setScreenOn, booted, setBooted, poweredOn, setPoweredOn, lampOn, toggleLamp, muted, toggleMuted }),
    [phase, screenOn, booted, poweredOn, lampOn, muted, toggleLamp, toggleMuted],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error("useGame outside GameProvider");
  return game;
}
