// Datenmodell der Demo, siehe Kurzkonzept.

export type Rolle = 'mitarbeiter' | 'abrechner'

/** Taktung in Minuten. */
export type Taktung = 1 | 6 | 10 | 15 | 30

export const TAKTUNGEN: Taktung[] = [1, 6, 10, 15, 30]

export interface Kunde {
  id: string
  name: string
  anschrift: string
  ustId?: string
  stundensatz?: number
  taktung?: Taktung
}

export interface Projekt {
  id: string
  kundeId: string
  name: string
  nummer: string
  stundensatz?: number
  taktung?: Taktung
  /** Vorgegebenes Stundenkontingent (optional) */
  kontingentStunden?: number
  aktiv: boolean
}

export interface Unterprojekt {
  id: string
  projektId: string
  name: string
  stundensatz?: number
  /** Vorgegebenes Stundenkontingent (optional) */
  kontingentStunden?: number
}

export interface Taetigkeit {
  id: string
  name: string
  abrechenbar: boolean
}

export interface Mitarbeiter {
  id: string
  name: string
  rolle: Rolle
  stundensatz?: number
}

export type EintragStatus = 'offen' | 'freigegeben' | 'abgerechnet'

export interface Zeiteintrag {
  id: string
  mitarbeiterId: string
  projektId: string
  unterprojektId?: string
  taetigkeitId: string
  /** Datum im Format JJJJ-MM-TT */
  datum: string
  /** Uhrzeit HH:MM, optional bei reiner Dauer-Erfassung */
  beginn?: string
  ende?: string
  /** Tatsächliche Dauer in Minuten (vor Taktung) */
  minuten: number
  beschreibung: string
  status: EintragStatus
  /** Gesetzt, sobald der Eintrag in einer Rechnung steht */
  rechnungId?: string
}

export interface LaufenderTimer {
  mitarbeiterId: string
  projektId: string
  unterprojektId?: string
  taetigkeitId: string
  beschreibung: string
  /** Startzeitpunkt als ISO-String. Der Timer läuft so auch bei geschlossenem Browser weiter. */
  start: string
  /** Gesetzt, solange der Timer pausiert ist (ISO-String) */
  pausiertSeit?: string
  /** Summe aller beendeten Pausen in Millisekunden */
  pausenMs?: number
}

export interface Einstellungen {
  standardStundensatz: number
  standardTaktung: Taktung
  firma: {
    name: string
    anschrift: string
    ustId: string
    iban: string
  }
}

export interface Rechnung {
  id: string
  /** Fortlaufende Nummer, z. B. RE-2026-0001 */
  nummer: string
  /** Rechnungsdatum JJJJ-MM-TT */
  datum: string
  kundeId: string
  /** Leistungszeitraum */
  von: string
  bis: string
  eintragIds: string[]
  netto: number
  ustSatz: number
  ust: number
  brutto: number
  /** Stornierte Rechnungen bleiben erhalten, damit die Nummernfolge lückenlos bleibt. */
  storniert?: boolean
}

export interface AppDaten {
  version: 1
  kunden: Kunde[]
  projekte: Projekt[]
  unterprojekte: Unterprojekt[]
  taetigkeiten: Taetigkeit[]
  mitarbeiter: Mitarbeiter[]
  eintraege: Zeiteintrag[]
  timer: LaufenderTimer[]
  rechnungen: Rechnung[]
  einstellungen: Einstellungen
}
