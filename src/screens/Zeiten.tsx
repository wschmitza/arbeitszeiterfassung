import { useState } from 'react'
import { useIch, useStore } from '../store'
import { Karte, ZuordnungFelder, useZuordnungText } from '../components'
import { datumDE, dauer, heute, minutenZwischen, neueId } from '../format'
import type { Zeiteintrag } from '../types'

const STATUS_TEXT = { offen: 'offen', freigegeben: 'freigegeben', abgerechnet: 'abgerechnet' }

function vorTagen(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return heute(d)
}

export function Zeiten() {
  const { daten, aendern } = useStore()
  const ich = useIch()
  const istAbrechner = ich.rolle === 'abrechner'
  const zuordnung = useZuordnungText()

  const [von, setVon] = useState(vorTagen(30))
  const [bis, setBis] = useState(heute())
  const [kundeId, setKundeId] = useState('')
  const [maId, setMaId] = useState('')
  const [bearbeiten, setBearbeiten] = useState<Zeiteintrag | null>(null)

  const sichtbar = daten.eintraege
    .filter((e) => (istAbrechner ? !maId || e.mitarbeiterId === maId : e.mitarbeiterId === ich.id))
    .filter((e) => e.datum >= von && e.datum <= bis)
    .filter((e) => !kundeId || daten.projekte.find((p) => p.id === e.projektId)?.kundeId === kundeId)
    .sort((a, b) => b.datum.localeCompare(a.datum) || (a.beginn ?? '').localeCompare(b.beginn ?? ''))

  const tage = [...new Set(sichtbar.map((e) => e.datum))]
  const summe = sichtbar.reduce((s, e) => s + e.minuten, 0)
  const name = (id: string) => daten.mitarbeiter.find((m) => m.id === id)?.name ?? ''
  const taetigkeit = (id: string) => daten.taetigkeiten.find((t) => t.id === id)?.name ?? ''

  const darfBearbeiten = (e: Zeiteintrag) =>
    e.status !== 'abgerechnet' && (istAbrechner || e.status === 'offen')

  const neu = () =>
    setBearbeiten({
      id: '',
      mitarbeiterId: ich.id,
      projektId: '',
      taetigkeitId: '',
      datum: heute(),
      beginn: '',
      ende: '',
      minuten: 0,
      beschreibung: '',
      status: 'offen',
    })

  const speichern = (e: Zeiteintrag) => {
    aendern((d) => ({
      ...d,
      eintraege: e.id
        ? d.eintraege.map((x) => (x.id === e.id ? e : x))
        : [...d.eintraege, { ...e, id: neueId() }],
    }))
    setBearbeiten(null)
  }

  const loeschen = (id: string) => {
    if (!confirm('Eintrag wirklich löschen?')) return
    aendern((d) => ({ ...d, eintraege: d.eintraege.filter((x) => x.id !== id) }))
    setBearbeiten(null)
  }

  const offeneIds = sichtbar.filter((e) => e.status === 'offen').map((e) => e.id)
  const alleFreigeben = () =>
    aendern((d) => ({
      ...d,
      eintraege: d.eintraege.map((x) => (offeneIds.includes(x.id) ? { ...x, status: 'freigegeben' } : x)),
    }))

  if (bearbeiten) {
    return (
      <EintragFormular
        eintrag={bearbeiten}
        istAbrechner={istAbrechner}
        onSpeichern={speichern}
        onAbbrechen={() => setBearbeiten(null)}
        onLoeschen={bearbeiten.id ? () => loeschen(bearbeiten.id) : undefined}
      />
    )
  }

  return (
    <>
      <Karte
        titel="Zeiten"
        aktion={
          <button className="primaer" onClick={neu}>
            + Eintrag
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
            Kunde
            <select value={kundeId} onChange={(e) => setKundeId(e.target.value)}>
              <option value="">alle</option>
              {daten.kunden.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
          {istAbrechner && (
            <label>
              Mitarbeiter
              <select value={maId} onChange={(e) => setMaId(e.target.value)}>
                <option value="">alle</option>
                {daten.mitarbeiter.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="summe">
          <span>
            {sichtbar.length} Einträge · <strong>{dauer(summe)}</strong>
          </span>
          {istAbrechner && offeneIds.length > 0 && (
            <button onClick={alleFreigeben}>{offeneIds.length} offene freigeben</button>
          )}
        </div>
      </Karte>

      {tage.map((tag) => {
        const eintraege = sichtbar.filter((e) => e.datum === tag)
        return (
          <Karte key={tag} titel={`${datumDE(tag)} · ${dauer(eintraege.reduce((s, e) => s + e.minuten, 0))}`}>
            <ul className="liste">
              {eintraege.map((e) => (
                <li
                  key={e.id}
                  className={darfBearbeiten(e) ? 'klickbar' : ''}
                  onClick={() => darfBearbeiten(e) && setBearbeiten(e)}
                >
                  <div>
                    <strong>{zuordnung(e.projektId, e.unterprojektId)}</strong>
                    <span className="leise">
                      {e.beginn && `${e.beginn}–${e.ende} · `}
                      {taetigkeit(e.taetigkeitId)}
                      {istAbrechner && ` · ${name(e.mitarbeiterId)}`}
                      {e.beschreibung && ` · ${e.beschreibung}`}
                    </span>
                  </div>
                  <div className="rechts">
                    <span className="dauer">{dauer(e.minuten)}</span>
                    <span className={`status ${e.status}`}>{STATUS_TEXT[e.status]}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Karte>
        )
      })}
      {tage.length === 0 && <p className="leise zentriert">Keine Einträge im gewählten Zeitraum.</p>}
    </>
  )
}

function EintragFormular(props: {
  eintrag: Zeiteintrag
  istAbrechner: boolean
  onSpeichern: (e: Zeiteintrag) => void
  onAbbrechen: () => void
  onLoeschen?: () => void
}) {
  const { daten } = useStore()
  const [e, setE] = useState(props.eintrag)
  const [modus, setModus] = useState<'uhrzeit' | 'dauer'>(props.eintrag.beginn || !props.eintrag.id ? 'uhrzeit' : 'dauer')
  const [dauerText, setDauerText] = useState(props.eintrag.minuten ? String(props.eintrag.minuten) : '')

  const minuten =
    modus === 'uhrzeit' ? (e.beginn && e.ende ? minutenZwischen(e.beginn, e.ende) : 0) : Number(dauerText) || 0
  const gueltig = e.projektId && e.taetigkeitId && e.datum && minuten > 0

  const speichern = () =>
    props.onSpeichern({
      ...e,
      minuten,
      beginn: modus === 'uhrzeit' ? e.beginn : undefined,
      ende: modus === 'uhrzeit' ? e.ende : undefined,
    })

  return (
    <Karte titel={props.eintrag.id ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}>
      <div className="formular">
        {props.istAbrechner && (
          <label>
            Mitarbeiter
            <select value={e.mitarbeiterId} onChange={(x) => setE({ ...e, mitarbeiterId: x.target.value })}>
              {daten.mitarbeiter.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <ZuordnungFelder {...e} onChange={(w) => setE({ ...e, ...w })} />
        <label>
          Datum
          <input type="date" value={e.datum} onChange={(x) => setE({ ...e, datum: x.target.value })} />
        </label>
        <div className="umschalter">
          <button className={modus === 'uhrzeit' ? 'aktiv' : ''} onClick={() => setModus('uhrzeit')}>
            Von–bis
          </button>
          <button className={modus === 'dauer' ? 'aktiv' : ''} onClick={() => setModus('dauer')}>
            Dauer
          </button>
        </div>
        {modus === 'uhrzeit' ? (
          <div className="zeile">
            <label>
              Beginn
              <input type="time" value={e.beginn ?? ''} onChange={(x) => setE({ ...e, beginn: x.target.value })} />
            </label>
            <label>
              Ende
              <input type="time" value={e.ende ?? ''} onChange={(x) => setE({ ...e, ende: x.target.value })} />
            </label>
          </div>
        ) : (
          <label>
            Dauer in Minuten
            <input inputMode="numeric" value={dauerText} onChange={(x) => setDauerText(x.target.value)} />
          </label>
        )}
        {minuten > 0 && <p className="leise">Dauer: {dauer(minuten)}</p>}
        <label>
          Beschreibung
          <input value={e.beschreibung} onChange={(x) => setE({ ...e, beschreibung: x.target.value })} />
        </label>
        {props.istAbrechner && (
          <label>
            Status
            <select value={e.status} onChange={(x) => setE({ ...e, status: x.target.value as Zeiteintrag['status'] })}>
              <option value="offen">offen</option>
              <option value="freigegeben">freigegeben</option>
            </select>
          </label>
        )}
        <div className="knopfreihe">
          <button className="primaer" disabled={!gueltig} onClick={speichern}>
            Speichern
          </button>
          <button onClick={props.onAbbrechen}>Abbrechen</button>
          {props.onLoeschen && (
            <button className="gefahr" onClick={props.onLoeschen}>
              Löschen
            </button>
          )}
        </div>
      </div>
    </Karte>
  )
}
