export const GESTATION_DAYS = 335;
export const RANGE_START = 320;
export const RANGE_END = 360;
export const WATCH_START = 315;

const DAY_MS = 86_400_000;

/** Tolkar YYYY-MM-DD som lokalt datum (undviker tidszonsglapp). */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toIso(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Lägger till kalendermånader, klämd till månadens sista dag. */
export function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
}

export function diffDays(a: Date, b: Date): number {
  const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((utc(a) - utc(b)) / DAY_MS);
}

/** Dräktighetsdag: betäckningsdagen räknas som dag 0. */
export function pregnancyDay(coverDate: string, today = new Date()): number {
  return diffDays(today, parseDate(coverDate));
}

export type Phase = "normal" | "watch" | "overdue";

export function phaseForDay(day: number): Phase {
  if (day > RANGE_END) return "overdue";
  if (day >= WATCH_START) return "watch";
  return "normal";
}

export const phaseColor: Record<Phase, string> = {
  normal: "#34D399",
  watch: "#F59E0B",
  overdue: "#EF4444",
};

export function foalingWindow(coverDate: string) {
  const cover = parseDate(coverDate);
  return { from: addDays(cover, RANGE_START), to: addDays(cover, RANGE_END) };
}

export function formatDate(date: Date, withYear = false): string {
  return date.toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export interface Milestone {
  id: string;
  title: string;
  detail: string;
  date: Date;
  day: number;
}

/** Svensk standardtidslinje utifrån betäckningsdatum. */
export function buildMilestones(coverDate: string): Milestone[] {
  const cover = parseDate(coverDate);
  const byDay = (id: string, day: number, title: string, detail: string): Milestone => ({
    id,
    title,
    detail,
    day,
    date: addDays(cover, day),
  });
  const byMonth = (id: string, month: number, title: string, detail: string): Milestone => {
    const date = addMonths(cover, month);
    return { id, title, detail, date, day: diffDays(date, cover) };
  };

  return [
    byDay("us-16", 16, "Ultraljud dag 16", "Första dräktighetskontrollen, kollar även om det är tvillingar."),
    byDay("us-45", 45, "Ultraljud dag 45", "Kontrollera att fostret utvecklas och har hjärtaktivitet."),
    byDay("us-90", 90, "Ultraljud dag 90", "Bekräfta dräktigheten och könsbestämning."),
    byMonth("vac-5", 5, "Vaccin mot virusabort (mån 5)", "Första dosen mot ekvint herpesvirus (EHV)."),
    byMonth("vac-7", 7, "Vaccin mot virusabort (mån 7)", "Andra dosen mot ekvint herpesvirus (EHV)."),
    byMonth("feed-8", 8, "Foderjustering (mån 8)", "Dags att öka energi och mineraler inför slutdräktigheten."),
    byMonth("vac-9", 9, "Vaccin mot virusabort (mån 9)", "Tredje dosen mot ekvint herpesvirus (EHV)."),
    byDay("booster-300", 300, "Boostervaccin dag 300", "Ger fölet skydd via råmjölken."),
    byDay("watch-315", WATCH_START, "Vakan börjar dag 315", "Börja kontrollera stoet dagligen och förbered fölningsboxen."),
  ].sort((a, b) => a.day - b.day);
}

export function nextMilestone(coverDate: string, today = new Date()): Milestone | null {
  const day = pregnancyDay(coverDate, today);
  return buildMilestones(coverDate).find((m) => m.day >= day) ?? null;
}

const WEEKLY: { fromWeek: number; text: string }[] = [
  { fromWeek: 0, text: "Embryot vandrar i livmodern och fäster runt dag 16. Håll stoet lugnt och undvik stress." },
  { fromWeek: 7, text: "Fostret har fått hjärtslag och organen anläggs. Inga särskilda åtgärder, men boka ultraljud." },
  { fromWeek: 13, text: "Fostret är nu ett litet föl i miniatyr. Stoet kan oftast arbeta som vanligt." },
  { fromWeek: 21, text: "Fostret växer stadigt och rör sig. Fortsätt med normalt foder och daglig rörelse." },
  { fromWeek: 29, text: "Tillväxten tar fart. Se till att stoet får tillräckligt med mineraler och vitaminer." },
  { fromWeek: 36, text: "Fostret går upp mest i vikt nu. Juvret kan börja bli lite fylligare." },
  { fromWeek: 42, text: "Slutspurten närmar sig. Förbered fölningsboxen och kolla att vaccinationerna är gjorda." },
  { fromWeek: 45, text: "Vakan närmar sig. Lär dig känna igen tecknen och ha veterinärens nummer nära." },
  { fromWeek: 48, text: "Fölningen kan komma när som helst. Titta till stoet ofta, särskilt på kvällen och natten." },
];

export function weeklyText(day: number): string {
  const week = Math.max(0, Math.floor(day / 7));
  return [...WEEKLY].reverse().find((w) => week >= w.fromWeek)?.text ?? WEEKLY[0].text;
}
