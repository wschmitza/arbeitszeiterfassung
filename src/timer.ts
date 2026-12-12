import type { LaufenderTimer, Zeiteintrag } from './types'
import { heute, neueId, uhrzeit } from './format'

/** Netto-Laufzeit des Timers in Millisekunden (ohne Pausen). */
export function laufzeitMs(t: LaufenderTimer, jetzt = Date.now()): number {
  const bis = t.pausiertSeit ? new Date(t.pausiertSeit).getTime() : jetzt
  return Math.max(0, bis - new Date(t.start).getTime() - (t.pausenMs ?? 0))
}

export function pausieren(t: LaufenderTimer): LaufenderTimer {
  return t.pausiertSeit ? t : { ...t, pausiertSeit: new Date().toISOString() }
}

export function fortsetzen(t: LaufenderTimer): LaufenderTimer {
  if (!t.pausiertSeit) return t
  const pause = Date.now() - new Date(t.pausiertSeit).getTime()
  return { ...t, pausiertSeit: undefined, pausenMs: (t.pausenMs ?? 0) + pause }
}

/**
 * Macht aus dem Timer einen Zeiteintrag. Pausen werden abgezogen; das Ende ergibt sich
 * aus Beginn + Netto-Minuten, damit Von–bis und Dauer immer übereinstimmen.
 */
export function eintragAus(t: LaufenderTimer): Zeiteintrag {
  const start = new Date(t.start)
  const minuten = Math.max(1, Math.round(laufzeitMs(t) / 60000))
  const ende = new Date(start.getTime() + minuten * 60000)
  return {
    id: neueId(),
    mitarbeiterId: t.mitarbeiterId,
    projektId: t.projektId,
    unterprojektId: t.unterprojektId,
    taetigkeitId: t.taetigkeitId,
    datum: heute(start),
    beginn: uhrzeit(start),
    ende: uhrzeit(ende),
    minuten,
    beschreibung: t.beschreibung,
    status: 'offen',
  }
}
