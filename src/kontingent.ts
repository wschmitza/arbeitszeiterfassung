import type { AppDaten } from './types'

export type KontingentStand = { kontingentMin: number; verbrauchtMin: number; restMin: number; anteil: number }

/**
 * Stand des Stundenkontingents eines Projekts oder Unterprojekts.
 * Gezählt wird die erfasste Zeit aller Mitarbeiter (vor Taktung); beim Projekt inklusive seiner Unterprojekte.
 * zusatzMin: z. B. die Minuten des gerade laufenden Timers.
 */
export function kontingentStand(daten: AppDaten, projektId: string, unterprojektId?: string, zusatzMin = 0): KontingentStand | null {
  const stunden = unterprojektId
    ? daten.unterprojekte.find((u) => u.id === unterprojektId)?.kontingentStunden
    : daten.projekte.find((p) => p.id === projektId)?.kontingentStunden
  if (!stunden) return null
  const verbrauchtMin =
    daten.eintraege
      .filter((e) => e.projektId === projektId && (!unterprojektId || e.unterprojektId === unterprojektId))
      .reduce((s, e) => s + e.minuten, 0) + zusatzMin
  const kontingentMin = stunden * 60
  return { kontingentMin, verbrauchtMin, restMin: kontingentMin - verbrauchtMin, anteil: verbrauchtMin / kontingentMin }
}

/** Kontingent, das für eine Auswahl gilt: zuerst das Unterprojekt, sonst das Projekt. */
export function geltendesKontingent(daten: AppDaten, projektId: string, unterprojektId?: string, zusatzMin = 0) {
  if (unterprojektId) {
    const u = kontingentStand(daten, projektId, unterprojektId, zusatzMin)
    if (u) return { stand: u, ebene: 'Unterprojekt' as const }
  }
  const p = kontingentStand(daten, projektId, undefined, zusatzMin)
  return p ? { stand: p, ebene: 'Projekt' as const } : null
}
