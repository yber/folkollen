import type { FoalingEventKey, Mare } from "./types";

const MIN = 60_000;

export const EVENT_LABEL: Record<FoalingEventKey, string> = {
  waterBroke: "Vattnet har gått",
  foalOut: "Fölet är ute",
  foalStanding: "Fölet står upp",
  foalNursing: "Fölet diar",
  placenta: "Efterbörd ute",
};

/** 1-2-3-regeln: minuter efter födseln. */
export const DEADLINES: Record<"foalStanding" | "foalNursing" | "placenta", { minutes: number; warning: string }> = {
  foalStanding: {
    minutes: 60,
    warning: "Fölet har inte rest sig på en timme. Hjälp det gärna på benen och kontakta veterinär om det dröjer.",
  },
  foalNursing: {
    minutes: 120,
    warning: "Fölet har inte diat på två timmar. Hjälp fölet till spenen och kontakta veterinär vid behov.",
  },
  placenta: {
    minutes: 180,
    warning: "Efterbörden har inte gått på tre timmar. Ring veterinär nu – det kan vara farligt för stoet.",
  },
};

export const DEADLINE_KEYS = ["foalStanding", "foalNursing", "placenta"] as const;
export type DeadlineKey = (typeof DEADLINE_KEYS)[number];

export type Events = NonNullable<Mare["foaling"]>;

export function isComplete(e: Events): boolean {
  return !!(e.foalOut && e.foalStanding && e.foalNursing && e.placenta);
}

/** Stegen som kan loggas just nu, första är det logiska nästa steget. */
export function pendingActions(e: Events): { key: FoalingEventKey; secondary?: boolean }[] {
  if (!e.foalOut) {
    return e.waterBroke ? [{ key: "foalOut" }] : [{ key: "waterBroke" }, { key: "foalOut", secondary: true }];
  }
  return (["foalStanding", "foalNursing", "placenta"] as const)
    .filter((k) => !e[k])
    .map((key, i) => ({ key, secondary: i > 0 }));
}

export function overdueKeys(e: Events, now: number): DeadlineKey[] {
  if (!e.foalOut) return [];
  return DEADLINE_KEYS.filter((k) => !e[k] && now - e.foalOut! > DEADLINE_KEYS_MS[k]);
}

const DEADLINE_KEYS_MS: Record<DeadlineKey, number> = {
  foalStanding: DEADLINES.foalStanding.minutes * MIN,
  foalNursing: DEADLINES.foalNursing.minutes * MIN,
  placenta: DEADLINES.placenta.minutes * MIN,
};

export const deadlineMs = (k: DeadlineKey) => DEADLINE_KEYS_MS[k];

const pad = (n: number) => String(n).padStart(2, "0");

/** Löpande stoppur: mm:ss, eller h:mm:ss efter en timme. */
export function formatStopwatch(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Kort varaktighet för loggen, t.ex. "33 min" eller "1 h 05 min". */
export function formatSpan(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(minutes / 60);
  return h > 0 ? `${h} h ${pad(minutes % 60)} min` : `${minutes} min`;
}

export function formatClock(at: number): string {
  return new Date(at).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export interface LogLine {
  key: FoalingEventKey;
  label: string;
  at: number;
  /** t.ex. "33 min efter att vattnet gick" */
  note?: string;
}

export function buildLog(e: Events): LogLine[] {
  const lines: LogLine[] = [];
  for (const key of Object.keys(EVENT_LABEL) as FoalingEventKey[]) {
    const at = e[key];
    if (!at) continue;
    let note: string | undefined;
    if (key === "foalOut" && e.waterBroke) note = `${formatSpan(at - e.waterBroke)} efter att vattnet gick`;
    else if (key !== "waterBroke" && key !== "foalOut" && e.foalOut) note = `${formatSpan(at - e.foalOut)} efter födseln`;
    lines.push({ key, label: EVENT_LABEL[key], at, note });
  }
  return lines.sort((a, b) => a.at - b.at);
}

/** Textversion att läsa upp eller skicka till veterinären. */
export function logToText(mare: Mare, e: Events, now = Date.now()): string {
  const lines = buildLog(e);
  const first = lines[0];
  const head = [
    `Fölningslogg – ${mare.name}${mare.stallion ? ` (e. ${mare.stallion})` : ""}`,
    first ? new Date(first.at).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" }) : "",
  ].filter(Boolean);
  const body = lines.map((l) => `${formatClock(l.at)}  ${l.label}${l.note ? ` (${l.note})` : ""}`);
  const open = e.foalOut
    ? DEADLINE_KEYS.filter((k) => !e[k]).map(
        (k) => `Ännu inte loggat: ${EVENT_LABEL[k].toLowerCase()} (${formatSpan(now - e.foalOut!)} efter födseln)`
      )
    : [];
  return [...head, "", ...body, ...(open.length ? ["", ...open] : [])].join("\n");
}
