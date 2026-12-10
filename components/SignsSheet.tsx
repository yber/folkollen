"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { ActionButton } from "./ActionButton";
import { vibrate } from "@/lib/haptics";
import type { SignInput } from "@/lib/types";

interface Props {
  mareName: string;
  onSave: (input: SignInput) => void;
  onClose: () => void;
}

export const formatPh = (ph: number) => ph.toFixed(1).replace(".", ",");

function Toggle({ label, hint, on, onToggle }: { label: string; hint: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => {
        vibrate(30);
        onToggle();
      }}
      className={`flex min-h-[64px] w-full items-center gap-4 rounded-2xl border px-4 text-left transition active:scale-[0.99] ${
        on ? "border-ok bg-ok/15" : "border-line bg-card"
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
          on ? "border-ok bg-ok text-bg" : "border-line"
        }`}
      >
        {on && <Check size={18} strokeWidth={3} />}
      </span>
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </span>
    </button>
  );
}

export function SignsSheet({ mareName, onSave, onClose }: Props) {
  const [udderFull, setUdderFull] = useState(false);
  const [waxPlugs, setWaxPlugs] = useState(false);
  const [relaxedPelvis, setRelaxedPelvis] = useState(false);
  const [measurePh, setMeasurePh] = useState(false);
  const [ph, setPh] = useState(7.0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const nothing = !udderFull && !waxPlugs && !relaxedPelvis && !measurePh;

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Logga tecken">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-3xl border border-b-0 border-line bg-bg">
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <div>
            <h2 className="text-xl font-bold">Logga tecken</h2>
            <p className="text-sm text-muted">{mareName} · idag</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Stäng"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-card text-muted"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-2">
          <Toggle label="Juver fyllt" hint="Juvret är spänt och fylligt" on={udderFull} onToggle={() => setUdderFull((v) => !v)} />
          <Toggle label="Vaxproppar" hint="Vaxdroppar på spenarna" on={waxPlugs} onToggle={() => setWaxPlugs((v) => !v)} />
          <Toggle
            label="Slappa bäckenband"
            hint="Svanskroken och bäckenbanden känns mjuka"
            on={relaxedPelvis}
            onToggle={() => setRelaxedPelvis((v) => !v)}
          />

          <div className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">Mjölk-pH</p>
                <p className="text-sm text-muted">Mät med teststicka</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={measurePh}
                aria-label="Logga mjölk-pH"
                onClick={() => {
                  vibrate(30);
                  setMeasurePh((v) => !v);
                }}
                className={`flex h-12 w-20 items-center rounded-full border px-1 transition ${
                  measurePh ? "justify-end border-ok bg-ok/20" : "justify-start border-line"
                }`}
              >
                <span className={`h-9 w-9 rounded-full ${measurePh ? "bg-ok" : "bg-muted/60"}`} />
              </button>
            </div>
            {measurePh && (
              <div className="mt-4">
                <p className="text-center text-4xl font-bold" style={{ color: ph <= 6.4 ? "#F59E0B" : "#F8FAFC" }}>
                  {formatPh(ph)}
                </p>
                <input
                  type="range"
                  min={6}
                  max={8}
                  step={0.1}
                  value={ph}
                  onChange={(e) => setPh(Number(e.target.value))}
                  aria-label="Mjölk-pH"
                  className="mt-3 h-10 w-full accent-[#34D399]"
                />
                <div className="flex justify-between text-xs text-muted">
                  <span>6,0</span>
                  <span>8,0</span>
                </div>
                {ph <= 6.4 && (
                  <p className="mt-3 text-sm text-watch">Lågt pH brukar tyda på att fölningen är nära. Håll extra uppsikt.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-line px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <ActionButton
            className="w-full"
            disabled={nothing}
            onClick={() =>
              onSave({ udderFull, waxPlugs, relaxedPelvis, milkPh: measurePh ? Math.round(ph * 10) / 10 : null })
            }
          >
            Spara observation
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
