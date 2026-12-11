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
