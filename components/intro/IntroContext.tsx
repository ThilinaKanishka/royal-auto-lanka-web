"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type IntroState = {
  /** true once the logo splash has finished (or was never shown) */
  introDone: boolean;
  setIntroDone: (done: boolean) => void;
};

const IntroContext = createContext<IntroState>({ introDone: true, setIntroDone: () => {} });

export function IntroProvider({ children }: { children: ReactNode }) {
  const [introDone, setIntroDone] = useState(false);
  const value = useMemo(() => ({ introDone, setIntroDone }), [introDone]);
  return <IntroContext.Provider value={value}>{children}</IntroContext.Provider>;
}

export const useIntro = () => useContext(IntroContext);
