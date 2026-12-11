import type { AppDaten, Taktung, Zeiteintrag } from './types'

/**
 * Stundensatz für einen Eintrag. Der spezifischste hinterlegte Satz gewinnt:
 * Unterprojekt > Projekt > Mitarbeiter > Kunde > Standardsatz.
 */
export function stundensatzFuer(daten: AppDaten, e: Zeiteintrag): number {
  const up = daten.unterprojekte.find((u) => u.id === e.unterprojektId)
  const projekt = daten.projekte.find((p) => p.id === e.projektId)
  const ma = daten.mitarbeiter.find((m) => m.id === e.mitarbeiterId)
  const kunde = daten.kunden.find((k) => k.id === projekt?.kundeId)
  return (
    up?.stundensatz ??
    projekt?.stundensatz ??
    ma?.stundensatz ??
    kunde?.stundensatz ??
    daten.einstellungen.standardStundensatz
  )
}

/** Taktung: Projekt > Kunde > Standard. */
export function taktungFuer(daten: AppDaten, e: Zeiteintrag): Taktung {
  const projekt = daten.projekte.find((p) => p.id === e.projektId)
  const kunde = daten.kunden.find((k) => k.id === projekt?.kundeId)
  return projekt?.taktung ?? kunde?.taktung ?? daten.einstellungen.standardTaktung
}

/** Rundet die Minuten auf die nächste volle Takteinheit auf. */
export function getaktet(minuten: number, taktung: Taktung): number {
  if (minuten <= 0) return 0
  return Math.ceil(minuten / taktung) * taktung
}

export function istAbrechenbar(daten: AppDaten, e: Zeiteintrag): boolean {
  return daten.taetigkeiten.find((t) => t.id === e.taetigkeitId)?.abrechenbar ?? true
}

/** Abrechenbare Minuten und Betrag in Euro für einen Eintrag. */
export function bewerte(daten: AppDaten, e: Zeiteintrag) {
  const taktung = taktungFuer(daten, e)
  const minuten = getaktet(e.minuten, taktung)
  const satz = stundensatzFuer(daten, e)
  const betrag = istAbrechenbar(daten, e) ? Math.round((minuten / 60) * satz * 100) / 100 : 0
  return { minuten, satz, taktung, betrag }
}

export interface Position {
  text: string
  stunden: number
  satz: number
  betrag: number
}

/** Fasst Einträge zu Rechnungspositionen zusammen: je Projekt/Unterprojekt, Tätigkeit und Stundensatz. */
export function positionen(daten: AppDaten, eintraege: Zeiteintrag[]): Position[] {
  const map = new Map<string, Position>()
  for (const e of eintraege) {
    if (!istAbrechenbar(daten, e)) continue
    const b = bewerte(daten, e)
    const p = daten.projekte.find((x) => x.id === e.projektId)
    const u = daten.unterprojekte.find((x) => x.id === e.unterprojektId)
    const t = daten.taetigkeiten.find((x) => x.id === e.taetigkeitId)
    const text = `${p?.nummer ?? ''} ${p?.name ?? ''}${u ? ` › ${u.name}` : ''} – ${t?.name ?? ''}`.trim()
    const key = `${text}|${b.satz}`
    const pos = map.get(key) ?? { text, stunden: 0, satz: b.satz, betrag: 0 }
    pos.stunden += b.minuten / 60
    pos.betrag = Math.round(pos.stunden * pos.satz * 100) / 100
    map.set(key, pos)
  }
  return [...map.values()].sort((a, b) => a.text.localeCompare(b.text))
}

export const UST_SATZ = 19

export function summen(pos: Position[], ustSatz = UST_SATZ) {
  const netto = Math.round(pos.reduce((s, p) => s + p.betrag, 0) * 100) / 100
  const ust = Math.round(netto * ustSatz) / 100
  return { netto, ust, brutto: Math.round((netto + ust) * 100) / 100 }
}

/** Nächste fortlaufende Rechnungsnummer im Format RE-JJJJ-0001 */
export function naechsteRechnungsnummer(daten: AppDaten, jahr: number): string {
  const praefix = `RE-${jahr}-`
  const max = daten.rechnungen
    .filter((r) => r.nummer.startsWith(praefix))
    .reduce((m, r) => Math.max(m, Number(r.nummer.slice(praefix.length)) || 0), 0)
  return `${praefix}${String(max + 1).padStart(4, '0')}`
}
