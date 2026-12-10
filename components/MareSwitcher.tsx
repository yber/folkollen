"use client";

import { Plus } from "lucide-react";
import { vibrate } from "@/lib/haptics";
import type { Mare } from "@/lib/types";

interface Props {
  mares: Mare[];
  activeId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
}

export function MareSwitcher({ mares, activeId, onSelect, onAdd }: Props) {
  return (
    <nav aria-label="Välj sto" className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
      {mares.map((m) => {
        const active = m.id === activeId;
        return (
          <button
            key={m.id}
            onClick={() => {
              vibrate(30);
              onSelect(m.id);
            }}
            aria-pressed={active}
            className={`min-h-[44px] shrink-0 rounded-full border px-5 text-sm font-semibold transition ${
              active ? "border-ok bg-ok/15 text-ink" : "border-line bg-card text-muted"
            }`}
          >
            {m.name}
          </button>
        );
      })}
      <button
        onClick={() => {
          vibrate(30);
          onAdd();
        }}
        className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border border-dashed border-line px-4 text-sm text-muted"
      >
        <Plus size={16} /> Lägg till
      </button>
    </nav>
  );
}
