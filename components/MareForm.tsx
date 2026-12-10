"use client";

import { useState, type FormEvent } from "react";
import { ChevronLeft, Trash2 } from "lucide-react";
import { ActionButton, BottomBar } from "./ActionButton";
import { addDays, toIso } from "@/lib/pregnancy";
import type { Mare, MareInput } from "@/lib/types";

interface Props {
  /** Befintligt sto vid redigering, annars nytt. */
  mare?: Mare;
  /** True när det är första stoet (välkomstläge). */
  first?: boolean;
  onSubmit: (input: MareInput) => void;
  onCancel?: () => void;
  onDelete?: () => void;
}

const fieldClass =
  "w-full min-h-[48px] rounded-xl border border-line bg-card px-4 text-base text-ink placeholder:text-muted/60 focus:border-ok focus:outline-none";

export function MareForm({ mare, first, onSubmit, onCancel, onDelete }: Props) {
  const today = new Date();
  const maxDate = toIso(today);
  const minDate = toIso(addDays(today, -400));

  const [name, setName] = useState(mare?.name ?? "");
  const [breed, setBreed] = useState(mare?.breed ?? "");
  const [coverDate, setCoverDate] = useState(mare?.coverDate ?? "");
  const [stallion, setStallion] = useState(mare?.stallion ?? "");
  const [vetPhone, setVetPhone] = useState(mare?.vetPhone ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      name: name.trim(),
      breed: breed.trim(),
      coverDate,
      stallion: stallion.trim(),
      vetPhone: vetPhone.trim(),
    });
  }

  const title = mare ? "Redigera sto" : first ? "Välkommen till Fölkollen" : "Lägg till sto";

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <div className="flex-1 space-y-5 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="-ml-2 flex min-h-[48px] items-center gap-1 px-2 text-muted"
          >
            <ChevronLeft size={20} /> Tillbaka
          </button>
        )}

        <header>
          <h1 className="text-2xl font-bold">{title}</h1>
          {first && (
            <p className="mt-2 text-muted">
              Lägg in ditt sto så räknar vi ut dräktighetsdag, viktiga datum och när det är dags att vaka.
            </p>
          )}
        </header>

        <label className="block space-y-2">
          <span className="text-sm text-muted">Stoets namn *</span>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="t.ex. Stjärna"
            autoComplete="off"
            className={fieldClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm text-muted">Ras</span>
          <input
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            placeholder="t.ex. Svenskt varmblod"
            autoComplete="off"
            className={fieldClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm text-muted">Betäckningsdatum *</span>
          <input
            required
            type="date"
            value={coverDate}
            min={minDate}
            max={maxDate}
            onChange={(e) => setCoverDate(e.target.value)}
            className={fieldClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm text-muted">Hingstens namn</span>
          <input
            value={stallion}
            onChange={(e) => setStallion(e.target.value)}
            placeholder="t.ex. Zack"
            autoComplete="off"
            className={fieldClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm text-muted">Närmaste veterinär (telefon)</span>
          <input
            type="tel"
            inputMode="tel"
            value={vetPhone}
            onChange={(e) => setVetPhone(e.target.value)}
            placeholder="t.ex. 070-123 45 67"
            autoComplete="off"
            className={fieldClass}
          />
          <span className="block text-xs text-muted">Används av knappen Akut / Veterinär.</span>
        </label>

        {mare && onDelete && (
          <div className="pb-4 pt-2">
            {confirmDelete ? (
              <div className="rounded-xl border border-danger/50 bg-card p-4">
                <p className="mb-3 text-sm">Vill du ta bort {mare.name}? Det går inte att ångra.</p>
                <div className="flex gap-3">
                  <ActionButton type="button" variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>
                    Avbryt
                  </ActionButton>
                  <ActionButton type="button" variant="danger" className="flex-1" onClick={onDelete}>
                    Ta bort
                  </ActionButton>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex min-h-[48px] items-center gap-2 text-danger"
              >
                <Trash2 size={18} /> Ta bort sto
              </button>
            )}
          </div>
        )}
      </div>

      <BottomBar>
        <ActionButton type="submit" className="w-full">
          {mare ? "Spara ändringar" : "Spara sto"}
        </ActionButton>
      </BottomBar>
    </form>
  );
}
