import { RANGE_END, RANGE_START, addDays, buildMilestones, foalingWindow, toIso } from "./pregnancy";
import type { Mare } from "./types";

const compact = (iso: string) => iso.replace(/-/g, "");

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Viker rader till max 75 tecken enligt RFC 5545. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 75) {
    parts.push(rest.slice(0, 75));
    rest = " " + rest.slice(75);
  }
  parts.push(rest);
  return parts.join("\r\n");
}

function stamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function event(opts: {
  uid: string;
  start: Date;
  /** Sista dagen (inklusive) */
  end?: Date;
  summary: string;
  description: string;
  alarm: boolean;
}): string[] {
  const last = opts.end ?? opts.start;
  const lines = [
    "BEGIN:VEVENT",
    `UID:${opts.uid}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART;VALUE=DATE:${compact(toIso(opts.start))}`,
    // DTEND är exklusivt för heldagshändelser
    `DTEND;VALUE=DATE:${compact(toIso(addDays(last, 1)))}`,
    `SUMMARY:${escapeText(opts.summary)}`,
    `DESCRIPTION:${escapeText(opts.description)}`,
  ];
  if (opts.alarm) {
    // Påminnelse kl. 09.00 dagen före
    lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(opts.summary)}`, "TRIGGER:-PT15H", "END:VALARM");
  }
  lines.push("END:VEVENT");
  return lines;
}

export function buildIcs(mare: Mare): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Fölkollen//folkollen.se//SV",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(`Fölkollen – ${mare.name}`)}`,
  ];

  for (const m of buildMilestones(mare.coverDate)) {
    lines.push(
      ...event({
        uid: `${mare.id}-${m.id}@folkollen.se`,
        start: m.date,
        summary: `${mare.name}: ${m.title}`,
        description: m.detail,
        alarm: true,
      })
    );
  }

  const window = foalingWindow(mare.coverDate);
  lines.push(
    ...event({
      uid: `${mare.id}-foaling-window@folkollen.se`,
      start: window.from,
      end: window.to,
      summary: `${mare.name}: Beräknad fölning (dag ${RANGE_START}–${RANGE_END})`,
      description: "Fölningen kan ske när som helst under perioden.",
      alarm: false,
    })
  );

  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Delar eller laddar ner kalenderfilen. Returnerar false om användaren avbröt. */
export async function exportIcs(mare: Mare): Promise<boolean> {
  const filename = `folkollen-${mare.name.toLowerCase().replace(/[^a-z0-9åäö]+/g, "-") || "sto"}.ics`;
  const file = new File([buildIcs(mare)], filename, { type: "text/calendar" });

  // På mobil (även installerad PWA) fungerar delningsmenyn bäst och låter användaren välja kalenderappen.
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Fölkollen – ${mare.name}` });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return false;
    }
  }

  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
