"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Check, ChevronLeft } from "lucide-react";
import { ActionButton, BottomBar } from "./ActionButton";
import { exportIcs } from "@/lib/ics";
import { buildMilestones, formatDate, phaseColor, pregnancyDay } from "@/lib/pregnancy";
import { vibrate } from "@/lib/haptics";
import { useStore } from "@/lib/store";
import type { Mare } from "@/lib/types";

interface Props {
  mare: Mare;
  onBack: () => void;
}

export function Timeline({ mare, onBack }: Props) {
  const { toggleMilestone } = useStore();
  const [toast, setToast] = useState<string | null>(null);
  const today = new Date();
  const day = pregnancyDay(mare.coverDate, today);
  const milestones = buildMilestones(mare.coverDate);
  const checked = mare.checklist ?? {};
  const doneCount = milestones.filter((m) => checked[m.id]).length;
  const nextId = milestones.find((m) => !checked[m.id] && m.day >= day)?.id;

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(id);
  }, [toast]);

  async function handleExport() {
    try {
      if (await exportIcs(mare)) setToast("Kalenderfilen är klar");
    } catch {
      setToast("Det gick inte att skapa kalenderfilen");
    }
  }

  return (
    <>
      <main className="flex-1 space-y-4 px-4 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <button onClick={onBack} className="-ml-2 flex min-h-[48px] items-center gap-1 px-2 text-muted">
          <ChevronLeft size={20} /> Tillbaka
        </button>

        <header>
          <h1 className="text-2xl font-bold">Tidslinje</h1>
          <p className="text-sm text-muted">
            {mare.name} · {doneCount} av {milestones.length} avklarade
          </p>
        </header>

        <ul className="space-y-3">
          {milestones.map((m) => {
            const done = !!checked[m.id];
            const passed = m.day < day;
            const isNext = m.id === nextId;
            const missed = passed && !done;
            const accent = isNext ? phaseColor.normal : missed ? phaseColor.watch : undefined;
            return (
              <li key={m.id}>
                <button
                  onClick={() => {
                    vibrate(30);
                    toggleMilestone(mare.id, m.id);
                  }}
                  aria-pressed={done}
                  className="flex min-h-[72px] w-full items-start gap-4 rounded-2xl border bg-card p-4 text-left transition active:scale-[0.99]"
                  style={{ borderColor: accent ?? "#2C3744" }}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                      done ? "border-ok bg-ok text-bg" : "border-line"
                    }`}
                  >
                    {done && <Check size={18} strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block font-semibold ${done ? "text-muted line-through" : ""}`}>{m.title}</span>
                    <span className="block text-sm text-muted">
                      {formatDate(m.date, true)} · dag {m.day}
                    </span>
                    <span className="mt-1 block text-sm">{m.detail}</span>
                    {isNext && (
                      <span className="mt-2 inline-block text-xs font-semibold" style={{ color: accent }}>
                        Nästa på tur
                      </span>
                    )}
                    {missed && (
                      <span className="mt-2 inline-block text-xs font-semibold" style={{ color: accent }}>
                        Inte avbockad
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </main>

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-28 z-20 mx-auto w-fit max-w-[90%] rounded-full border border-line bg-card px-4 py-2 text-sm shadow-lg"
        >
          {toast}
        </div>
      )}

      <BottomBar>
        <ActionButton className="w-full" onClick={handleExport}>
          <CalendarPlus size={20} /> Lägg i kalendern (.ics)
        </ActionButton>
      </BottomBar>
    </>
  );
}
