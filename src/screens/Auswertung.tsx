import { kontingentStand } from '../kontingent'
import { KontingentBalken } from '../KontingentBalken'
import { useState } from 'react'
import { useStore } from '../store'
import { Karte, useZuordnungText } from '../components'
import { bewerte } from '../abrechnung'
import { dauer, euro, heute } from '../format'
import { zeitenCsv } from '../export'

function monatsanfang() {
  const d = new Date()
  return heute(new Date(d.getFullYear(), d.getMonth(), 1))
}

interface Zeile {
  id: string
  name: string
  min: number
  minGetaktet: number
  betrag: number
}

function addiere(map: Map<string, Zeile>, id: string, name: string, min: number, minGetaktet: number, betrag: number) {
  const z = map.get(id) ?? { id, name, min: 0, minGetaktet: 0, betrag: 0 }
  z.min += min
  z.minGetaktet += minGetaktet
  z.betrag += betrag
  map.set(id, z)
}

export function Auswertung() {
  const { daten } = useStore()
  const [von, setVon] = useState(() => {
    // Standard: letzte 30 Tage, damit die Beispieldaten sofort sichtbar sind
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return heute(d)
  })
  const [bis, setBis] = useState(heute())

  const eintraege = daten.eintraege.filter((e) => e.datum >= von && e.datum <= bis)
  const kunden = new Map<string, Zeile>()
  const projekte = new Map<string, Zeile>()
  const mitarbeiter = new Map<string, Zeile>()
  let gesamt = { min: 0, minGetaktet: 0, betrag: 0, offen: 0 }

  for (const e of eintraege) {
    const b = bewerte(daten, e)
    const p = daten.projekte.find((x) => x.id === e.projektId)
    const k = daten.kunden.find((x) => x.id === p?.kundeId)
    const m = daten.mitarbeiter.find((x) => x.id === e.mitarbeiterId)
    addiere(kunden, k?.id ?? '?', k?.name ?? '?', e.minuten, b.minuten, b.betrag)
    addiere(projekte, p?.id ?? '?', `${p?.nummer ?? ''} ${p?.name ?? ''}`, e.minuten, b.minuten, b.betrag)
    addiere(mitarbeiter, m?.id ?? '?', m?.name ?? '?', e.minuten, b.minuten, b.betrag)
    gesamt = {
      min: gesamt.min + e.minuten,
      minGetaktet: gesamt.minGetaktet + b.minuten,
      betrag: gesamt.betrag + b.betrag,
      offen: gesamt.offen + (e.status === 'abgerechnet' ? 0 : b.betrag),
    }
  }

  const tabelle = (titel: string, map: Map<string, Zeile>) => {
    const zeilen = [...map.values()].sort((a, b) => b.betrag - a.betrag)
    const max = Math.max(1, ...zeilen.map((z) => z.betrag))
    return (
      <Karte titel={titel}>
        <table className="tabelle">
          <thead>
            <tr>
              <th>Name</th>
              <th className="r">Zeit</th>
              <th className="r">getaktet</th>
              <th className="r">Betrag</th>
            </tr>
          </thead>
          <tbody>
            {zeilen.map((z) => (
              <tr key={z.id}>
                <td>
                  {z.name}
                  <div className="balken" style={{ width: `${(z.betrag / max) * 100}%` }} />
                </td>
                <td className="r">{dauer(z.min)}</td>
                <td className="r">{dauer(z.minGetaktet)}</td>
                <td className="r">{euro(z.betrag)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Karte>
    )
  }

  return (
    <>
      <Karte
        titel="Auswertung"
        aktion={
          <button onClick={() => zeitenCsv(daten, eintraege, `Zeiten ${von} bis ${bis}.csv`)} disabled={eintraege.length === 0}>
            CSV-Export
          </button>
        }
      >
        <div className="filter">
          <label>
            Von
            <input type="date" value={von} onChange={(e) => setVon(e.target.value)} />
          </label>
          <label>
            Bis
            <input type="date" value={bis} onChange={(e) => setBis(e.target.value)} />
          </label>
          <label>
            Schnellwahl
            <select
              value=""
              onChange={(e) => {
                const d = new Date()
                if (e.target.value === 'monat') {
                  setVon(monatsanfang())
                  setBis(heute())
                } else if (e.target.value === 'vormonat') {
                  setVon(heute(new Date(d.getFullYear(), d.getMonth() - 1, 1)))
                  setBis(heute(new Date(d.getFullYear(), d.getMonth(), 0)))
                } else if (e.target.value === 'jahr') {
                  setVon(`${d.getFullYear()}-01-01`)
                  setBis(heute())
                }
              }}
            >
              <option value="">– wählen –</option>
              <option value="monat">Dieser Monat</option>
              <option value="vormonat">Letzter Monat</option>
              <option value="jahr">Dieses Jahr</option>
            </select>
          </label>
        </div>
        <div className="kennzahlen">
          <div>
            <span className="leise">Erfasst</span>
            <strong>{dauer(gesamt.min)}</strong>
          </div>
          <div>
            <span className="leise">Abrechenbar (getaktet)</span>
            <strong>{dauer(gesamt.minGetaktet)}</strong>
          </div>
          <div>
            <span className="leise">Wert netto</span>
            <strong>{euro(gesamt.betrag)}</strong>
          </div>
          <div>
            <span className="leise">Noch nicht abgerechnet</span>
            <strong>{euro(gesamt.offen)}</strong>
          </div>
        </div>
      </Karte>
      {eintraege.length === 0 ? (
        <p className="leise zentriert">Keine Einträge im Zeitraum.</p>
      ) : (
        <>
          {tabelle('Nach Kunde', kunden)}
          {tabelle('Nach Projekt', projekte)}
          {tabelle('Nach Mitarbeiter', mitarbeiter)}
        </>
      )}
      <Kontingente />
    </>
  )
}

/** Übersicht aller Stundenkontingente, unabhängig vom gewählten Zeitraum. */
function Kontingente() {
  const { daten } = useStore()
  const zuordnung = useZuordnungText()
  const zeilen: Array<{ key: string; text: string; unter: boolean; stand: NonNullable<ReturnType<typeof kontingentStand>> }> = []
  for (const p of daten.projekte) {
    const st = kontingentStand(daten, p.id)
    if (st) zeilen.push({ key: p.id, text: zuordnung(p.id), unter: false, stand: st })
    for (const u of daten.unterprojekte.filter((x) => x.projektId === p.id)) {
      const su = kontingentStand(daten, p.id, u.id)
      if (su) zeilen.push({ key: u.id, text: st ? `› ${u.name}` : zuordnung(p.id, u.id), unter: !!st, stand: su })
    }
  }
  return (
    <Karte titel="Stundenkontingente">
      {zeilen.length === 0 ? (
        <p className="leise">Noch keine Kontingente. Sie lassen sich unter Stammdaten › Projekte festlegen.</p>
      ) : (
        <ul className="liste kontingent-liste">
          {zeilen.map((z) => (
            <li key={z.key} className={z.unter ? 'unter-eintrag' : ''}>
              <strong>{z.text}</strong>
              <KontingentBalken stand={z.stand} />
            </li>
          ))}
        </ul>
      )}
      <p className="leise klein-text">Gezählt wird die erfasste Zeit aller Mitarbeiter seit Projektbeginn, vor Taktung.</p>
    </Karte>
  )
}
