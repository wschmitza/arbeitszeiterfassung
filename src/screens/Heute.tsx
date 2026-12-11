import { useEffect, useState } from 'react'
import { useIch, useStore } from '../store'
import { Karte, ZuordnungFelder, useZuordnungText } from '../components'
import { dauer, heute, neueId, stoppuhr, uhrzeit } from '../format'

export function Heute() {
  const { daten, aendern } = useStore()
  const ich = useIch()
  const zuordnung = useZuordnungText()
  const timer = daten.timer.find((t) => t.mitarbeiterId === ich.id)

  const [auswahl, setAuswahl] = useState<{ projektId: string; unterprojektId?: string; taetigkeitId: string }>({
    projektId: '',
    taetigkeitId: '',
  })
  const [beschreibung, setBeschreibung] = useState('')
  const [jetzt, setJetzt] = useState(() => Date.now())

  useEffect(() => {
    if (!timer) return
    const i = setInterval(() => setJetzt(Date.now()), 1000)
    return () => clearInterval(i)
  }, [timer])

  const starten = () => {
    aendern((d) => ({
      ...d,
      timer: [
        ...d.timer.filter((t) => t.mitarbeiterId !== ich.id),
        { mitarbeiterId: ich.id, ...auswahl, beschreibung, start: new Date().toISOString() },
      ],
    }))
    setJetzt(Date.now())
  }

  const stoppen = () => {
    if (!timer) return
    const start = new Date(timer.start)
    const ende = new Date()
    const minuten = Math.max(1, Math.round((ende.getTime() - start.getTime()) / 60000))
    aendern((d) => ({
      ...d,
      timer: d.timer.filter((t) => t.mitarbeiterId !== ich.id),
      eintraege: [
        ...d.eintraege,
        {
          id: neueId(),
          mitarbeiterId: ich.id,
          projektId: timer.projektId,
          unterprojektId: timer.unterprojektId,
          taetigkeitId: timer.taetigkeitId,
          datum: heute(start),
          beginn: uhrzeit(start),
          ende: uhrzeit(ende),
          minuten,
          beschreibung: timer.beschreibung,
          status: 'offen',
        },
      ],
    }))
    setBeschreibung('')
  }

  const verwerfen = () => aendern((d) => ({ ...d, timer: d.timer.filter((t) => t.mitarbeiterId !== ich.id) }))

  const heutige = daten.eintraege
    .filter((e) => e.mitarbeiterId === ich.id && e.datum === heute())
    .sort((a, b) => (a.beginn ?? '').localeCompare(b.beginn ?? ''))
  const summe = heutige.reduce((s, e) => s + e.minuten, 0)
  const taetigkeit = (id: string) => daten.taetigkeiten.find((t) => t.id === id)?.name ?? ''

  return (
    <>
      <Karte titel={`Hallo ${ich.name.split(' ')[0]}`}>
        {timer ? (
          <div className="timer laeuft">
            <div className="stoppuhr">{stoppuhr((jetzt - new Date(timer.start).getTime()) / 1000)}</div>
            <div className="timer-info">
              <strong>{zuordnung(timer.projektId, timer.unterprojektId)}</strong>
              <span>
                {taetigkeit(timer.taetigkeitId)}
                {timer.beschreibung && ` · ${timer.beschreibung}`}
              </span>
              <span className="leise">gestartet um {uhrzeit(new Date(timer.start))} Uhr</span>
            </div>
            <div className="knopfreihe">
              <button className="primaer stopp" onClick={stoppen}>
                Stopp
              </button>
              <button className="leise" onClick={verwerfen}>
                Verwerfen
              </button>
            </div>
          </div>
        ) : (
          <div className="formular">
            <ZuordnungFelder {...auswahl} onChange={setAuswahl} />
            <label>
              Beschreibung
              <input value={beschreibung} onChange={(e) => setBeschreibung(e.target.value)} placeholder="Woran arbeiten Sie?" />
            </label>
            <button className="primaer start" disabled={!auswahl.projektId || !auswahl.taetigkeitId} onClick={starten}>
              Start
            </button>
          </div>
        )}
      </Karte>

      <Karte titel={`Heute · ${dauer(summe)}`}>
        {heutige.length === 0 ? (
          <p className="leise">Noch keine Einträge für heute.</p>
        ) : (
          <ul className="liste">
            {heutige.map((e) => (
              <li key={e.id}>
                <div>
                  <strong>{zuordnung(e.projektId, e.unterprojektId)}</strong>
                  <span className="leise">
                    {e.beginn}–{e.ende} · {taetigkeit(e.taetigkeitId)}
                    {e.beschreibung && ` · ${e.beschreibung}`}
                  </span>
                </div>
                <span className="dauer">{dauer(e.minuten)}</span>
              </li>
            ))}
          </ul>
        )}
      </Karte>
    </>
  )
}
