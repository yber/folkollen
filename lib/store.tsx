"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { FoalingEventKey, Mare, MareInput, SignInput } from "./types";

const STORAGE_KEY = "folkollen:v1";

interface Persisted {
  mares: Mare[];
  activeId: string | null;
}

interface StoreValue extends Persisted {
  hydrated: boolean;
  activeMare: Mare | null;
  addMare: (input: MareInput) => void;
  updateMare: (id: string, input: MareInput) => void;
  removeMare: (id: string) => void;
  toggleMilestone: (mareId: string, milestoneId: string) => void;
  addSign: (mareId: string, input: SignInput) => void;
  removeSign: (mareId: string, signId: string) => void;
  logFoalingEvent: (mareId: string, key: FoalingEventKey) => void;
  undoFoalingEvent: (mareId: string) => void;
  resetFoaling: (mareId: string) => void;
  setActive: (id: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Persisted;
      if (Array.isArray(parsed.mares)) return { mares: parsed.mares, activeId: parsed.activeId ?? null };
    }
  } catch {
    // Trasig eller blockerad lagring – börja om med tomt läge.
  }
  return { mares: [], activeId: null };
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>({ mares: [], activeId: null });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Lagringen är full eller blockerad; appen fortsätter i minnet.
    }
  }, [state, hydrated]);

  const addMare = useCallback((input: MareInput) => {
    const mare: Mare = { ...input, id: newId(), createdAt: Date.now() };
    setState((s) => ({ mares: [...s.mares, mare], activeId: mare.id }));
  }, []);

  const updateMare = useCallback((id: string, input: MareInput) => {
    setState((s) => ({ ...s, mares: s.mares.map((m) => (m.id === id ? { ...m, ...input } : m)) }));
  }, []);

  const removeMare = useCallback((id: string) => {
    setState((s) => {
      const mares = s.mares.filter((m) => m.id !== id);
      return { mares, activeId: s.activeId === id ? mares[0]?.id ?? null : s.activeId };
    });
  }, []);

  const toggleMilestone = useCallback((mareId: string, milestoneId: string) => {
    setState((s) => ({
      ...s,
      mares: s.mares.map((m) =>
        m.id === mareId
          ? { ...m, checklist: { ...m.checklist, [milestoneId]: !m.checklist?.[milestoneId] } }
          : m
      ),
    }));
  }, []);

  const addSign = useCallback((mareId: string, input: SignInput) => {
    const entry = { ...input, id: newId(), at: Date.now() };
    setState((s) => ({
      ...s,
      mares: s.mares.map((m) => (m.id === mareId ? { ...m, signs: [...(m.signs ?? []), entry] } : m)),
    }));
  }, []);

  const removeSign = useCallback((mareId: string, signId: string) => {
    setState((s) => ({
      ...s,
      mares: s.mares.map((m) =>
        m.id === mareId ? { ...m, signs: (m.signs ?? []).filter((e) => e.id !== signId) } : m
      ),
    }));
  }, []);

  const patchMare = useCallback((mareId: string, fn: (m: Mare) => Mare) => {
    setState((s) => ({ ...s, mares: s.mares.map((m) => (m.id === mareId ? fn(m) : m)) }));
  }, []);

  const logFoalingEvent = useCallback(
    (mareId: string, key: FoalingEventKey) =>
      patchMare(mareId, (m) => (m.foaling?.[key] ? m : { ...m, foaling: { ...m.foaling, [key]: Date.now() } })),
    [patchMare]
  );

  const undoFoalingEvent = useCallback(
    (mareId: string) =>
      patchMare(mareId, (m) => {
        const entries = Object.entries(m.foaling ?? {}) as [FoalingEventKey, number][];
        if (entries.length === 0) return m;
        const [latest] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
        const { [latest]: _removed, ...rest } = m.foaling ?? {};
        return { ...m, foaling: rest };
      }),
    [patchMare]
  );

  const resetFoaling = useCallback(
    (mareId: string) => patchMare(mareId, (m) => ({ ...m, foaling: undefined })),
    [patchMare]
  );

  const setActive = useCallback((id: string) => setState((s) => ({ ...s, activeId: id })), []);

  const value = useMemo<StoreValue>(() => {
    const activeMare = state.mares.find((m) => m.id === state.activeId) ?? state.mares[0] ?? null;
    return { ...state, hydrated, activeMare, addMare, updateMare, removeMare, toggleMilestone, addSign, removeSign, logFoalingEvent, undoFoalingEvent, resetFoaling, setActive };
  }, [state, hydrated, addMare, updateMare, removeMare, toggleMilestone, addSign, removeSign, logFoalingEvent, undoFoalingEvent, resetFoaling, setActive]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore måste användas inom StoreProvider");
  return ctx;
}
