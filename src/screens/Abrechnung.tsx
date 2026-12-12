import { useState } from 'react'
import { useStore } from '../store'
import { Karte } from '../components'
import { naechsteRechnungsnummer, positionen, summen, UST_SATZ } from '../abrechnung'
import { datumDE, euro, heute, neueId } from '../format'
import { leistungsnachweisPdf, rechnungPdf, rechnungsausgangCsv } from '../export'
import type { Rechnung } from '../types'
import { useUi } from '../ui'

function vormonat() {
  const d = new Date()
  return {
    von: heute(new Date(d.getFullYear(), d.getMonth() - 1, 1)),
    bis: heute(new Date(d.getFullYear(), d.getMonth(), 0)),
  }
}

export function Abrechnung() {
  const { daten, aendern } = useStore()
  const { bestaetigen, melden } = useUi()
  const [kundeId, setKundeId] = useState(daten.kunden[0]?.id ?? '')
  const [von, setVon] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return heute(d)
  })
  const [bis, setBis] = useState(heute())

  const projektIds = new Set(daten.projekte.filter((p) => p.kundeId === kundeId).map((p) => p.id))
  const imZeitraum = daten.eintraege.filter((e) => projektIds.has(e.projektId) && e.datum >= von && e.datum <= bis)
  const abrechenbar = imZeitraum.filter((e) => e.status === 'freigegeben')
  const offen = imZeitraum.filter((e) => e.status === 'offen')
  const pos = positionen(daten, abrechenbar)
  const s = summen(pos)

  const rechnungErstellen = async () => {
    const ok = await bestaetigen({
      titel: `Rechnung über ${euro(s.brutto)} erstellen?`,
      text: `Die ${abrechenbar.length} Einträge werden danach gesperrt. Eine Rechnung lässt sich nur noch stornieren.`,
      aktion: 'Erstellen',
    })
    if (!ok) return
    const r: Rechnung = {
      id: neueId(),
      nummer: naechsteRechnungsnummer(daten, new Date().getFullYear()),
      datum: heute(),
      kundeId,
      von,
      bis,
      eintragIds: abrechenbar.map((e) => e.id),
      netto: s.netto,
      ustSatz: UST_SATZ,
      ust: s.ust,
      brutto: s.brutto,
    }
    const ids = new Set(r.eintragIds)
    const neu = {
      ...daten,
      rechnungen: [...daten.rechnungen, r],
      eintraege: daten.eintraege.map((e) => (ids.has(e.id) ? { ...e, status: 'abgerechnet' as const, rechnungId: r.id } : e)),
    }
    aendern(() => neu)
    rechnungPdf(neu, r)
    melden(`Rechnung ${r.nummer} erstellt, PDF wird geladen`)
  }

  const stornieren = async (r: Rechnung) => {
    const ok = await bestaetigen({
      titel: `Rechnung ${r.nummer} stornieren?`,
      text: 'Die Rechnung bleibt als storniert erhalten. Ihre Einträge werden wieder freigegeben.',
      aktion: 'Stornieren',
      destruktiv: true,
    })
    if (!ok) return
    aendern((d) => ({
      ...d,
      rechnungen: d.rechnungen.map((x) => (x.id === r.id ? { ...x, storniert: true } : x)),
      eintraege: d.eintraege.map((e) => (e.rechnungId === r.id ? { ...e, status: 'freigegeben', rechnungId: undefined } : e)),
    }))
    melden(`Rechnung ${r.nummer} storniert`)
  }

  const rechnungen = [...daten.rechnungen].sort((a, b) => b.nummer.localeCompare(a.nummer))
  const kundeName = (id: string) => daten.kunden.find((k) => k.id === id)?.name ?? ''

  return (
    <>
      <Karte titel="Abrechnung">
        <div className="filter">
          <label>
            Kunde
            <select value={kundeId} onChange={(e) => setKundeId(e.target.value)}>
              {daten.kunden.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Von
            <input type="date" value={von} onChange={(e) => setVon(e.target.value)} />
          </label>
          <label>
            Bis
            <input type="date" value={bis} onChange={(e) => setBis(e.target.value)} />
          </label>
          <label>
            &nbsp;
            <button
              onClick={() => {
                const v = vormonat()
                setVon(v.von)
                setBis(v.bis)
              }}
            >
              Letzter Monat
            </button>
          </label>
        </div>
        {offen.length > 0 && (
          <p className="hinweis">
            {offen.length} Einträge im Zeitraum sind noch nicht freigegeben und werden nicht berechnet. Freigabe unter „Zeiten“.
          </p>
        )}
      </Karte>

      <Karte titel="Rechnungsvorschau">
        {pos.length === 0 ? (
          <p className="leise">Keine freigegebenen, noch nicht abgerechneten Einträge für diesen Kunden im Zeitraum.</p>
        ) : (
          <>
            <table className="tabelle">
              <thead>
                <tr>
                  <th>Leistung</th>
                  <th className="r">Std.</th>
                  <th className="r nur-breit">Satz</th>
                  <th className="r">Betrag</th>
                </tr>
              </thead>
              <tbody>
                {pos.map((p) => (
                  <tr key={p.text + p.satz}>
                    <td>{p.text}</td>
                    <td className="r">{p.stunden.toLocaleString('de-DE', { maximumFractionDigits: 2 })}</td>
                    <td className="r nur-breit">{euro(p.satz)}</td>
                    <td className="r">{euro(p.betrag)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} className="fuss-text">Netto</td>
                  <td className="nur-breit" />
                  <td className="r">{euro(s.netto)}</td>
                </tr>
                <tr>
                  <td colSpan={2} className="fuss-text">zzgl. {UST_SATZ} % USt</td>
                  <td className="nur-breit" />
                  <td className="r">{euro(s.ust)}</td>
                </tr>
                <tr className="fett">
                  <td colSpan={2} className="fuss-text">Rechnungsbetrag</td>
                  <td className="nur-breit" />
                  <td className="r">{euro(s.brutto)}</td>
                </tr>
              </tfoot>
            </table>
          </>
        )}
        <div className="knopfreihe abstand">
          <button className="primaer" disabled={pos.length === 0} onClick={() => void rechnungErstellen()}>
            Rechnung erstellen (PDF)
          </button>
          <button
            disabled={imZeitraum.length === 0}
            onClick={() => leistungsnachweisPdf(daten, kundeId, von, bis, imZeitraum.filter((e) => e.status !== 'offen'))}
          >
            Leistungsnachweis (PDF)
          </button>
        </div>
      </Karte>

      <Karte
        titel="Rechnungen"
        aktion={
          <button disabled={rechnungen.length === 0} onClick={() => rechnungsausgangCsv(daten, rechnungen)}>
            Export Buchhaltung (CSV)
          </button>
        }
      >
        {rechnungen.length === 0 ? (
          <p className="leise">Noch keine Rechnungen erstellt.</p>
        ) : (
          <ul className="liste">
            {rechnungen.map((r) => (
              <li key={r.id}>
                <div>
                  <strong className={r.storniert ? 'durch' : ''}>
                    {r.nummer} · {kundeName(r.kundeId)}
                  </strong>
                  <span className="leise">
                    {datumDE(r.datum)} · Leistung {datumDE(r.von)}–{datumDE(r.bis)}
                    {r.storniert && ' · storniert'}
                  </span>
                </div>
                <div className="rechts">
                  <span className="dauer">{euro(r.brutto)}</span>
                  <span className="knopfreihe">
                    <button className="klein" onClick={() => rechnungPdf(daten, r)}>
                      PDF
                    </button>
                    <button
                      className="klein"
                      onClick={() =>
                        leistungsnachweisPdf(daten, r.kundeId, r.von, r.bis, daten.eintraege.filter((e) => r.eintragIds.includes(e.id)))
                      }
                    >
                      Nachweis
                    </button>
                    {!r.storniert && (
                      <button className="klein gefahr" onClick={() => void stornieren(r)}>
                        Storno
                      </button>
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="leise abstand">
          Der Buchhaltungs-Export ist eine vereinfachte Vorstufe für DATEV (SKR03, Erlöskonto 8400). Ein echter DATEV-Import braucht das offizielle Format und die Kontenzuordnung Ihres Steuerberaters.
        </p>
      </Karte>
    </>
  )
}
