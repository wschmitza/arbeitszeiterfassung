export const neueId = () => crypto.randomUUID()

const pad = (n: number) => String(n).padStart(2, '0')

/** Heutiges Datum als JJJJ-MM-TT in lokaler Zeit. */
export function heute(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function uhrzeit(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 95 -> "1:35 h" */
export function dauer(minuten: number): string {
  const h = Math.floor(minuten / 60)
  return `${h}:${pad(Math.round(minuten % 60))} h`
}

/** Sekunden -> "01:02:03" für den laufenden Timer */
export function stoppuhr(sekunden: number): string {
  const s = Math.max(0, Math.floor(sekunden))
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

/** "2026-12-11" -> "11.12.2026" */
export function datumDE(iso: string): string {
  const [j, m, t] = iso.split('-')
  return `${t}.${m}.${j}`
}

const euroFormat = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
export const euro = (n: number) => euroFormat.format(n)

/** Minuten zwischen zwei Uhrzeiten HH:MM; über Mitternacht wird ein Tag addiert. */
export function minutenZwischen(beginn: string, ende: string): number {
  const [bh, bm] = beginn.split(':').map(Number)
  const [eh, em] = ende.split(':').map(Number)
  let diff = eh * 60 + em - (bh * 60 + bm)
  if (diff < 0) diff += 24 * 60
  return diff
}

/** Optionale Zahl aus einem Eingabefeld: leer -> undefined */
export function optZahl(wert: string): number | undefined {
  if (wert.trim() === '') return undefined
  const n = Number(wert.replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}
