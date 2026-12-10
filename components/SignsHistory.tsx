"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { formatPh } from "./SignsSheet";
import { vibrate } from "@/lib/haptics";
import type { SignEntry } from "@/lib/types";

const COLLAPSED_COUNT = 3;

function describe(e: SignEntry): string[] {
  return [
    e.udderFull && "Juver fyllt",
    e.waxPlugs && "Vaxproppar",
    e.relaxedPelvis && "Slappa bäckenband",
    e.milkPh !== null && `Mjölk-pH ${formatPh(e.milkPh)}`,
  ].filter((x): x is string => Boolean(x));
}

function formatStamp(at: number): string {
  const d = new Date(at);
  const date = d.toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
  const time = d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
  return `${date} kl. ${time}`;
}

export function SignsHistory({ signs, onRemove }: { signs: SignEntry[]; onRemove: (id: string) => void }) {
  const [showAll, setShowAll] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const sorted = [...signs].sort((a, b) => b.at - a.at);
  const visible = showAll ? sorted : sorted.slice(0, COLLAPSED_COUNT);

  return (
    <section className="rounded-2xl border border-line bg-card p-4">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Loggade tecken</h2>
      <ul className="space-y-3">
        {visible.map((e) => (
          <li key={e.id} className="flex items-start justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
            <div>
              <p className="text-sm text-muted">{formatStamp(e.at)}</p>
              <p className="text-sm">{describe(e).join(" · ")}</p>
            </div>
            {confirmId === e.id ? (
              <button
                onClick={() => {
                  vibrate(30);
                  onRemove(e.id);
                  setConfirmId(null);
                }}
                className="min-h-[44px] shrink-0 rounded-xl bg-danger px-3 text-sm font-semibold text-white"
              >
                Ta bort
              </button>
            ) : (
              <button
                onClick={() => setConfirmId(e.id)}
                aria-label="Ta bort observation"
                className="flex h-11 w-11 shrink-0 items-center justify-center text-muted"
              >
                <Trash2 size={18} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {sorted.length > COLLAPSED_COUNT && (
        <button onClick={() => setShowAll((v) => !v)} className="mt-3 min-h-[44px] text-sm font-semibold text-ok">
          {showAll ? "Visa färre" : `Visa alla (${sorted.length})`}
        </button>
      )}
    </section>
  );
}
