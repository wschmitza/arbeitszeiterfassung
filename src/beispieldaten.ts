import type { AppDaten, Zeiteintrag } from './types'
import { heute } from './format'

// Fiktive Beispieldaten. Das Repository ist öffentlich: keine echten Kundendaten hier ablegen.

export function beispieldaten(): AppDaten {
  const kunden = [
    { id: 'k1', name: 'Stadtwerke Musterstadt', anschrift: 'Hauptstraße 1, 12345 Musterstadt', ustId: 'DE123456789', stundensatz: 120 },
    { id: 'k2', name: 'Bio-Genossenschaft Grünfeld eG', anschrift: 'Am Feldrand 7, 23456 Grünfeld', taktung: 6 as const },
    { id: 'k3', name: 'Verein Regionale Ernährung e. V.', anschrift: 'Marktplatz 3, 34567 Beispielhausen', stundensatz: 80 },
  ]
  const projekte = [
    { id: 'p1', kundeId: 'k1', name: 'Energieberatung 2027', nummer: 'P-2026-01', kontingentStunden: 20, aktiv: true },
    { id: 'p2', kundeId: 'k1', name: 'Vertragsprüfung Lieferanten', nummer: 'P-2026-02', stundensatz: 150, aktiv: true },
    { id: 'p3', kundeId: 'k2', name: 'Satzungsänderung', nummer: 'P-2026-03', kontingentStunden: 4, aktiv: true },
    { id: 'p4', kundeId: 'k3', name: 'Ernährungsstrategie Landkreis', nummer: 'P-2026-04', kontingentStunden: 30, aktiv: true },
  ]
  const unterprojekte = [
    { id: 'u1', projektId: 'p1', name: 'Bestandsaufnahme' },
    { id: 'u2', projektId: 'p1', name: 'Maßnahmenplan' },
    { id: 'u3', projektId: 'p4', name: 'Workshops', stundensatz: 90, kontingentStunden: 16 },
    { id: 'u4', projektId: 'p4', name: 'Abschlussbericht' },
  ]
  const taetigkeiten = [
    { id: 't1', name: 'Beratung', abrechenbar: true },
    { id: 't2', name: 'Recherche', abrechenbar: true },
    { id: 't3', name: 'Besprechung', abrechenbar: true },
    { id: 't4', name: 'Dokumentation', abrechenbar: true },
    { id: 't5', name: 'Fahrtzeit', abrechenbar: true },
    { id: 't6', name: 'Intern', abrechenbar: false },
  ]
  const mitarbeiter = [
    { id: 'm1', name: 'Anna Beispiel', rolle: 'abrechner' as const, stundensatz: 110 },
    { id: 'm2', name: 'Ben Muster', rolle: 'mitarbeiter' as const },
    { id: 'm3', name: 'Carla Probe', rolle: 'mitarbeiter' as const, stundensatz: 95 },
    { id: 'm4', name: 'David Test', rolle: 'mitarbeiter' as const },
    { id: 'm5', name: 'Eva Vorlage', rolle: 'mitarbeiter' as const },
  ]

  // Einträge für die letzten 14 Tage, deterministisch erzeugt.
  const vorlagen: Array<[string, string, string | undefined, string, number, string]> = [
    ['m2', 'p1', 'u1', 't2', 95, 'Verbrauchsdaten ausgewertet'],
    ['m3', 'p2', undefined, 't1', 140, 'Rahmenvertrag Lieferant A geprüft'],
    ['m1', 'p3', undefined, 't3', 47, 'Abstimmung mit dem Vorstand'],
    ['m4', 'p4', 'u3', 't1', 180, 'Workshop Gemeinschaftsverpflegung'],
    ['m5', 'p4', 'u4', 't4', 75, 'Kapitel Ist-Analyse'],
    ['m2', 'p1', 'u2', 't1', 120, 'Maßnahmen priorisiert'],
    ['m3', 'p4', 'u3', 't5', 50, 'Fahrt zum Workshop'],
    ['m1', 'p1', undefined, 't6', 30, 'Teambesprechung'],
  ]
  const eintraege: Zeiteintrag[] = []
  const jetzt = new Date()
  for (let tag = 1; tag <= 14; tag++) {
    const d = new Date(jetzt)
    d.setDate(d.getDate() - tag)
    if (d.getDay() === 0 || d.getDay() === 6) continue
    for (let i = 0; i < 3; i++) {
      const [ma, p, u, t, min, text] = vorlagen[(tag * 3 + i) % vorlagen.length]
      const beginnMin = 8 * 60 + i * 150
      const b = `${String(Math.floor(beginnMin / 60)).padStart(2, '0')}:${String(beginnMin % 60).padStart(2, '0')}`
      const endeMin = beginnMin + min
      const e = `${String(Math.floor(endeMin / 60)).padStart(2, '0')}:${String(endeMin % 60).padStart(2, '0')}`
      eintraege.push({
        id: `e${tag}-${i}`,
        mitarbeiterId: ma,
        projektId: p,
        unterprojektId: u,
        taetigkeitId: t,
        datum: heute(d),
        beginn: b,
        ende: e,
        minuten: min,
        beschreibung: text,
        status: tag > 7 ? 'freigegeben' : 'offen',
      })
    }
  }

  return {
    version: 1,
    kunden,
    projekte,
    unterprojekte,
    taetigkeiten,
    mitarbeiter,
    eintraege,
    timer: [],
    rechnungen: [],
    einstellungen: {
      standardStundensatz: 100,
      standardTaktung: 15,
      firma: {
        name: 'Musterberatung GmbH',
        anschrift: 'Beispielweg 12, 10115 Berlin',
        ustId: 'DE999999999',
        iban: 'DE00 0000 0000 0000 0000 00',
      },
    },
  }
}
