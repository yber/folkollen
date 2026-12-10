"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronLeft, Copy, Phone, Undo2 } from "lucide-react";
import { ActionButton, BottomBar } from "./ActionButton";
import {
  DEADLINES,
  DEADLINE_KEYS,
  EVENT_LABEL,
  buildLog,
  deadlineMs,
  formatClock,
  formatSpan,
  formatStopwatch,
  isComplete,
  logToText,
  overdueKeys,
  pendingActions,
} from "@/lib/foaling";
import { vibrate } from "@/lib/haptics";
import { useStore } from "@/lib/store";
import { phaseColor } from "@/lib/pregnancy";
import type { Mare } from "@/lib/types";

interface Props {
  mare: Mare;
  onBack: () => void;
}

function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Håller skärmen tänd medan klockan är öppen (om webbläsaren stöder det). */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        if ("wakeLock" in navigator) lock = await navigator.wakeLock.request("screen");
      } catch {
        // Stöds inte eller nekades – klockan fungerar ändå.
      }
    };
    const onVisible = () => document.visibilityState === "visible" && request();
    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function FoalingClock({ mare, onBack }: Props) {
  const { logFoalingEvent, undoFoalingEvent, resetFoaling } = useStore();
  const now = useNow();
  useWakeLock();

  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const events = mare.foaling ?? {};
  const log = buildLog(events);
  const actions = pendingActions(events);
  const complete = isComplete(events);
  const overdue = overdueKeys(events, now);
  const vetHref = mare.vetPhone ? `tel:${mare.vetPhone.replace(/[^\d+]/g, "")}` : null;
  const amber = phaseColor.watch;

  // Mjuk vibration första gången en gräns passeras.
  const warned = useRef(new Set<string>());
  useEffect(() => {
    const fresh = overdue.filter((k) => !warned.current.has(k));
    if (fresh.length) {
      fresh.forEach((k) => warned.current.add(k));
      vibrate(200);
    }
  }, [overdue]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(id);
  }, [toast]);

  async function handleCopy() {
    setToast((await copyText(logToText(mare, events))) ? "Loggen är kopierad" : "Det gick inte att kopiera");
  }

  const stopwatchStart = events.waterBroke;
  const stopwatchEnd = events.foalOut ?? now;

  return (
    <>
      <main className="flex-1 space-y-4 px-4 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <button onClick={onBack} className="-ml-2 flex min-h-[48px] items-center gap-1 px-2 text-muted">
            <ChevronLeft size={20} /> Tillbaka
          </button>
          {vetHref && (
            <a
              href={vetHref}
              onClick={() => vibrate(30)}
              className="flex min-h-[48px] items-center gap-2 rounded-full bg-danger px-4 text-sm font-semibold text-white"
            >
              <Phone size={16} /> Ring vet
            </a>
          )}
        </div>

        <header>
          <h1 className="text-2xl font-bold">Fölningsklockan</h1>
          <p className="text-sm text-muted">{mare.name}</p>
        </header>

        {overdue.map((k) => (
          <section
            key={k}
            role="alert"
            className="flex gap-3 rounded-2xl border p-4 text-sm"
            style={{ borderColor: amber, background: `${amber}1A` }}
          >
            <AlertTriangle size={20} className="shrink-0" style={{ color: amber }} />
            <p>{DEADLINES[k].warning}</p>
          </section>
        ))}

        {log.length === 0 && (
          <section className="rounded-2xl border border-line bg-card p-5 text-center text-muted">
            Tryck på knappen längst ner när vattnet har gått. Då startar stoppuret och loggen börjar.
          </section>
        )}

        {stopwatchStart && (
          <section className="rounded-2xl border border-line bg-card p-5 text-center">
            <p className="text-sm text-muted">{events.foalOut ? "Vattnet gick till fölet var ute" : "Sedan vattnet gick"}</p>
            <p className="text-6xl font-bold tabular-nums" style={{ color: events.foalOut ? undefined : phaseColor.normal }}>
              {formatStopwatch(stopwatchEnd - stopwatchStart)}
            </p>
          </section>
        )}

        {events.foalOut && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Efter födseln · 1-2-3-regeln</h2>
            {DEADLINE_KEYS.map((k) => {
              const doneAt = events[k];
              const target = deadlineMs(k);
              const elapsed = (doneAt ?? now) - events.foalOut!;
              const late = !doneAt && elapsed > target;
              const color = doneAt ? phaseColor.normal : late ? amber : "#94A3B8";
              return (
                <div key={k} className="rounded-2xl border bg-card p-4" style={{ borderColor: late ? amber : "#2C3744" }}>
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{EVENT_LABEL[k]}</p>
                    <p className="text-sm tabular-nums" style={{ color }}>
                      {doneAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Check size={14} strokeWidth={3} /> efter {formatSpan(elapsed)}
                        </span>
                      ) : (
                        `${formatStopwatch(elapsed)} / ${DEADLINES[k].minutes / 60} h`
                      )}
                    </p>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.min(elapsed / target, 1) * 100}%`, background: color }}
                    />
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {complete && (
          <section className="rounded-2xl border border-ok bg-ok/10 p-4 text-sm">
            Allt är loggat. Fölningen ser bra ut – kopiera loggen om du vill visa den för veterinären.
          </section>
        )}

        {log.length > 0 && (
          <section className="rounded-2xl border border-line bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Tidslogg</h2>
              <button
                onClick={() => {
                  vibrate(30);
                  undoFoalingEvent(mare.id);
                }}
                className="flex min-h-[44px] items-center gap-1 text-sm text-muted"
              >
                <Undo2 size={16} /> Ångra senaste
              </button>
            </div>
            <ul className="space-y-3">
              {log.map((l) => (
                <li key={l.key} className="flex gap-4">
                  <span className="w-[4.5rem] shrink-0 font-mono text-sm tabular-nums text-muted">{formatClock(l.at)}</span>
                  <span>
                    <span className="block font-semibold">{l.label}</span>
                    {l.note && <span className="block text-sm text-muted">{l.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <ActionButton variant="secondary" className="mt-4 w-full" onClick={handleCopy}>
              <Copy size={18} /> Kopiera logg
            </ActionButton>
          </section>
        )}

        {log.length > 0 && (
          <div className="pb-2">
            {confirmReset ? (
              <div className="rounded-xl border border-danger/50 bg-card p-4">
                <p className="mb-3 text-sm">Vill du rensa loggen och börja om? Det går inte att ångra.</p>
                <div className="flex gap-3">
                  <ActionButton variant="secondary" className="flex-1" onClick={() => setConfirmReset(false)}>
                    Avbryt
                  </ActionButton>
                  <ActionButton
                    variant="danger"
                    className="flex-1"
                    onClick={() => {
                      resetFoaling(mare.id);
                      warned.current.clear();
                      setConfirmReset(false);
                    }}
                  >
                    Rensa
                  </ActionButton>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfirmReset(true)} className="min-h-[48px] text-sm text-muted underline">
                Rensa loggen och börja om
              </button>
            )}
          </div>
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-28 z-20 mx-auto w-fit max-w-[90%] rounded-full border border-line bg-card px-4 py-2 text-sm shadow-lg"
        >
          {toast}
        </div>
      )}

      {actions.length > 0 && (
        <BottomBar>
          <div className="space-y-2">
            {actions.map(({ key, secondary }) => (
              <ActionButton
                key={key}
                variant={secondary ? "secondary" : "primary"}
                className={`w-full ${secondary ? "" : "min-h-[72px] text-lg"}`}
                onClick={() => logFoalingEvent(mare.id, key)}
              >
                {key === "foalOut" && secondary ? "Fölet är redan ute" : EVENT_LABEL[key]}
              </ActionButton>
            ))}
          </div>
        </BottomBar>
      )}
    </>
  );
}
