"use client";

import { create } from "zustand";

/** Client state shared between the copilot and the pages it drives. */
type CopilotState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Rows the AI asked to highlight (student ids). */
  highlighted: number[];
  highlight: (ids: number[]) => void;
  /** Set by the provider so anything can send a message to the copilot. */
  ask: (text: string) => void;
  /** Set by the provider: client-side navigation for frontend tools. */
  navigate: (href: string) => void;
};

export const useCopilot = create<CopilotState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
  highlighted: [],
  highlight: (ids) => {
    set({ highlighted: ids });
    setTimeout(() => set((s) => (s.highlighted === ids ? { highlighted: [] } : s)), 12_000);
  },
  ask: () => {},
  navigate: () => {},
}));

export const askCopilot = (text: string) => useCopilot.getState().ask(text);
