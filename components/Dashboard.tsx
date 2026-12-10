"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, ChevronRight, ClipboardList, Pencil, Phone, Timer } from "lucide-react";
import { SignsHistory } from "./SignsHistory";
import { SignsSheet } from "./SignsSheet";
import { vibrate } from "@/lib/haptics";
import { useStore } from "@/lib/store";
import { ActionButton, ActionLink, BottomBar } from "./ActionButton";
import { ProgressRing } from "./ProgressRing";
import {
  GESTATION_DAYS,
  RANGE_END,
  RANGE_START,
  addDays,
  foalingWindow,
  formatDate,
  nextMilestone,
  parseDate,
  phaseColor,
  phaseForDay,
  pregnancyDay,
  weeklyText,
} from "@/lib/pregnancy";
import type { Mare } from "@/lib/types";

interface Props {
  mare: Mare;
  onEdit: () => void;
  onOpenTimeline: () => void;
  onOpenFoaling: () => void;
}

/** Håller "idag" aktuell, även om appen ligger öppen över midnatt. */
function useToday(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setToday(new Date());
    document.addEventListener("visibilitychange", refresh);
    const id = window.setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(id);
    };
  }, []);
  return today;
}

function daysLabel(n: number): string {
  if (n === 0) return "idag";
  if (n === 1) return "imorgon";
  return `om ${n} dagar`;
}

export function Dashboard({ mare, onEdit, onOpenTimeline, onOpenFoaling }: Props) {
  const [toast, setToast] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { addSign, removeSign } = useStore();
  const today = useToday();

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const day = Math.max(pregnancyDay(mare.coverDate, today), 0);
  const phase = phaseForDay(day);
  const color = phaseColor[phase];
  const window_ = foalingWindow(mare.coverDate);
  const expected = addDays(parseDate(mare.coverDate), GESTATION_DAYS);
  const next = nextMilestone(mare.coverDate, today);
  const subtitle = [mare.breed, mare.stallion && `e. ${mare.stallion}`].filter(Boolean).join(" · ");
  const vetHref = mare.vetPhone ? `tel:${mare.vetPhone.replace(/[^\d+]/g, "")}` : null;

  return (
    <>
      <main className="flex-1 space-y-4 px-4 pb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">{mare.name}</h1>
            {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            onClick={onEdit}
            aria-label={`Redigera ${mare.name}`}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-card text-muted"
          >
            <Pencil size={18} />
          </button>
        </div>

        <section className="rounded-2xl border border-line bg-card px-4 py-6">
          <ProgressRing day={day} total={GESTATION_DAYS} color={color} />
          <p className="mt-4 text-center text-sm font-medium" style={{ color }}>
            {phase === "normal" && "Normal dräktighet"}
            {phase === "watch" && "Vaka – fölning kan ske när som helst"}
            {phase === "overdue" && "Över dag 360 – kontakta veterinär"}
          </p>
        </section>

        <section className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
          <CalendarClock size={22} className="shrink-0" style={{ color }} />
          <div>
            <p className="text-sm text-muted">
              Beräknad fölning (dag {RANGE_START}–{RANGE_END})
            </p>
            <p className="font-semibold">
              {formatDate(window_.from)} – {formatDate(window_.to, true)}
            </p>
            <p className="text-xs text-muted">Medeldräktighet dag {GESTATION_DAYS}: {formatDate(expected, true)}</p>
          </div>
        </section>

        {phase !== "normal" && (
          <section
            className="flex gap-3 rounded-2xl border p-4 text-sm"
            style={{ borderColor: color, background: `${color}1A` }}
          >
            <AlertTriangle size={20} className="shrink-0" style={{ color }} />
            <p>
              {phase === "watch"
                ? "Nu är det vaka. Titta till stoet flera gånger per dygn och ha veterinärens nummer nära."
                : "Stoet har gått över dag 360. Ring veterinär för bedömning."}
            </p>
          </section>
        )}

        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Just nu</h2>
          {next ? (
            <div className="mb-4">
              <p className="text-sm text-muted">Nästa milstolpe</p>
              <p className="font-semibold">{next.title}</p>
              <p className="text-sm text-muted">
                {formatDate(next.date, true)} · {daysLabel(next.day - day)}
              </p>
              <p className="mt-1 text-sm">{next.detail}</p>
            </div>
          ) : (
            <p className="mb-4 text-sm text-muted">Alla milstolpar är avklarade.</p>
          )}
          <div className="border-t border-line pt-3">
            <p className="text-sm text-muted">Vecka {Math.floor(day / 7) + 1}</p>
            <p className="text-sm">{weeklyText(day)}</p>
          </div>
          <button
            onClick={() => {
              vibrate(30);
              onOpenTimeline();
            }}
            className="mt-4 flex min-h-[48px] w-full items-center justify-between rounded-xl border border-line px-4 text-sm font-semibold"
          >
            Tidslinje och checklista <ChevronRight size={18} className="text-muted" />
          </button>
        </section>

        {mare.signs && mare.signs.length > 0 && (
          <SignsHistory signs={mare.signs} onRemove={(id) => removeSign(mare.id, id)} />
        )}
      </main>

      {sheetOpen && (
        <SignsSheet
          mareName={mare.name}
          onClose={() => setSheetOpen(false)}
          onSave={(input) => {
            addSign(mare.id, input);
            setSheetOpen(false);
            setToast("Observationen är sparad");
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-28 z-20 mx-auto w-fit max-w-[90%] rounded-full border border-line bg-card px-4 py-2 text-sm shadow-lg"
        >
          {toast}
        </div>
      )}

      <BottomBar>
        <div className="flex items-stretch gap-2">
          <ActionButton
            variant="secondary"
            className="flex-1 flex-col gap-0 text-sm"
            onClick={() => setSheetOpen(true)}
          >
            <ClipboardList size={20} />
            Logga tecken
          </ActionButton>
          <ActionButton
            className="flex-[1.5] flex-col gap-0 text-sm"
            style={{ background: color }}
            onClick={onOpenFoaling}
          >
            <Timer size={24} />
            Fölningsklockan
          </ActionButton>
          {vetHref ? (
            <ActionLink href={vetHref} variant="danger" className="flex-1 flex-col gap-0 text-sm">
              <Phone size={20} />
              Akut / Vet
            </ActionLink>
          ) : (
            <ActionButton
              variant="danger"
              className="flex-1 flex-col gap-0 text-sm"
              onClick={() => {
                setToast("Lägg till veterinärens nummer först");
                onEdit();
              }}
            >
              <Phone size={20} />
              Akut / Vet
            </ActionButton>
          )}
        </div>
      </BottomBar>
    </>
  );
}
