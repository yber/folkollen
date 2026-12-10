# Fölkollen (folkollen.se)

Svensk dräktighets- och fölningsapp för hästägare. Mobil-först PWA, byggd för användning i stall med dålig täckning.

## Stack
- Next.js 13.5 (App Router), TypeScript (strict), Tailwind CSS 3, `lucide-react`.
- Next 13.5 valdes eftersom utvecklingsmaskinen kör Node 18.12 (Next 14+ kräver ≥ 18.17). Uppgradera Node + Next tillsammans; då kan `viewport` flyttas till egen `export const viewport`.
- Inget backend, ingen inloggning. All data i `localStorage` (nyckel `folkollen:v1`) via `lib/store.tsx` (context + hook). Appen måste fungera 100 % offline.
- PWA: `public/manifest.json` + `public/sw.js` (registreras bara i produktionsbygge). Ikoner genereras med `npm run icons`.

## Struktur
- `app/` – sidor och layout (layouten är mobilramen).
- `components/` – UI-komponenter. `lib/` – ren logik (`pregnancy.ts` beräkningar/tidslinje, `store.tsx` state, `haptics.ts`).
- Datum lagras som `YYYY-MM-DD` och tolkas som lokala datum (`parseDate`), aldrig via `new Date("YYYY-MM-DD")` (UTC-glapp).
- Dräktighetsdag: betäckningsdagen = dag 0. Medeldräktighet 335, fölningsintervall dag 320–360, vaka från dag 315.

## Språk
All UI-text på naturlig, idiomatisk svenska. Kod, identifierare och kommentarer får vara svenska/engelska i samma stil som omgivande kod.

## Design ("Nordic Night Barn")
- Dark mode som standard. Tailwind-tokens i `tailwind.config.ts`: `bg #0F1419`, `card #1A222B`, `line #2C3744`, `ink #F8FAFC`, `muted #94A3B8`.
- Statusfärger: `ok #34D399` (normal), `watch #F59E0B` (vaka, dag 315+), `danger #EF4444` (akut/veterinär, över dag 360).
- Mobil-ram: appen centreras på desktop (`max-w-md mx-auto min-h-screen border-x border-line`) och fyller skärmen på telefon.
- Enhandsfattning: primära knappar ligger i `BottomBar` (`sticky bottom-0`), minst 56 px höga, anropar `vibrate(30)` (via `ActionButton`/`ActionLink`). Pek-mål minst 44–48 px.
- Respektera `env(safe-area-inset-*)`.

## Kommandon
- `npm run dev` – utvecklingsserver på localhost:3000
- `npm run build` – måste gå igenom utan TypeScript- eller byggfel innan arbete lämnas över.

## Roadmap (MVP 1.0)
Klart: onboarding/stoväxlare, startskärm, tidslinje + checklista + `.ics`-export, Logga tecken (bottom sheet), Fölningsklockan (live-läge med tidslogg och "Kopiera logg"). MVP 1.0 är funktionellt komplett; nästa steg är test på riktig telefon och veterinärgranskning av texter/tröskelvärden.
