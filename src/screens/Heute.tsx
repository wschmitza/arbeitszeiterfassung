import { useEffect, useState } from 'react'
import { useIch, useStore } from '../store'
import { Karte, ZuordnungFelder, useZuordnungText } from '../components'
import { dauer, heute, neueId, stoppuhr, uhrzeit } from '../format'
import { useUi } from '../ui'
import { IconPlay } from '../icons'

type Auswahl = { projektId: string; unterprojektId?: string; taetigkeitId: string }

export function Heute() {
  const { daten, aendern } = useStore()
  const ich = useIch()
  const zuordnung = useZuordnungText()
  const timer = daten.timer.find((t) => t.mitarbeiterId === ich.id)

  const { melden } = useUi()
  const [auswahl, setAuswahl] = useState<Auswahl>({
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

  const starten = (a: Auswahl, text: string) => {
    aendern((d) => ({
      ...d,
      timer: [
        ...d.timer.filter((t) => t.mitarbeiterId !== ich.id),
        { mitarbeiterId: ich.id, ...a, beschreibung: text, start: new Date().toISOString() },
      ],
    }))
    setJetzt(Date.now())
  }

  // Schnellstart: die zuletzt genutzten Kombinationen aus Projekt und Tätigkeit (max. 4)
  const zuletzt: Auswahl[] = []
  for (const e of [...daten.eintraege].filter((e) => e.mitarbeiterId === ich.id).sort((a, b) => b.datum.localeCompare(a.datum) || (b.beginn ?? '').localeCompare(a.beginn ?? ''))) {
    const p = daten.projekte.find((x) => x.id === e.projektId)
    if (!p?.aktiv) continue
    if (zuletzt.some((z) => z.projektId === e.projektId && z.unterprojektId === e.unterprojektId && z.taetigkeitId === e.taetigkeitId)) continue
    zuletzt.push({ projektId: e.projektId, unterprojektId: e.unterprojektId, taetigkeitId: e.taetigkeitId })
    if (zuletzt.length === 4) break
  }

  const stoppen = () => {
    if (!timer) return
    const start = new Date(timer.start)
    const minuten = Math.max(1, Math.round((Date.now() - start.getTime()) / 60000))
    // Ende aus Start + Minuten, damit Von–bis und Dauer immer übereinstimmen
    const ende = new Date(start.getTime() + minuten * 60000)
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
    melden(`Eintrag gesichert · ${dauer(minuten)}`)
  }

  const verwerfen = () => {
    const alt = timer
    aendern((d) => ({ ...d, timer: d.timer.filter((t) => t.mitarbeiterId !== ich.id) }))
    if (alt)
      melden('Timer verworfen', {
        text: 'Widerrufen',
        ausfuehren: () => aendern((d) => ({ ...d, timer: [...d.timer.filter((t) => t.mitarbeiterId !== alt.mitarbeiterId), alt] })),
      })
  }

  const heutige = daten.eintraege
    .filter((e) => e.mitarbeiterId === ich.id && e.datum === heute())
    .sort((a, b) => (a.beginn ?? '').localeCompare(b.beginn ?? ''))
  const summe = heutige.reduce((s, e) => s + e.minuten, 0)
  const taetigkeit = (id: string) => daten.taetigkeiten.find((t) => t.id === id)?.name ?? ''

  return (
    <>
      {timer ? (
        <Karte>
          <div className="timer laeuft">
            <div className="stoppuhr" role="timer" aria-live="off">
              {stoppuhr((jetzt - new Date(timer.start).getTime()) / 1000)}
            </div>
            <div className="timer-info">
              <strong>{zuordnung(timer.projektId, timer.unterprojektId)}</strong>
              <span>
                {taetigkeit(timer.taetigkeitId)}
                {timer.beschreibung && ` · ${timer.beschreibung}`}
              </span>
              <span className="leise">gestartet um {uhrzeit(new Date(timer.start))} Uhr</span>
            </div>
            <div className="knopfreihe zentriert-reihe">
              <button className="primaer stopp" onClick={stoppen}>
                Stopp
              </button>
              <button className="text-knopf" onClick={verwerfen}>
                Verwerfen
              </button>
            </div>
          </div>
        </Karte>
      ) : (
        <>
          {zuletzt.length > 0 && (
            <Karte titel="Schnellstart">
              <ul className="liste">
                {zuletzt.map((z) => (
                  <li key={`${z.projektId}-${z.unterprojektId}-${z.taetigkeitId}`}>
                    <button className="zeilen-knopf" onClick={() => starten(z, '')}>
                      <span className="zeile-text">
                        <strong>{zuordnung(z.projektId, z.unterprojektId)}</strong>
                        <span className="leise">{taetigkeit(z.taetigkeitId)}</span>
                      </span>
                      <span className="play-kreis" aria-label="Timer starten">
                        <IconPlay />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Karte>
          )}
          <Karte titel={zuletzt.length > 0 ? 'Anderes Projekt' : 'Timer starten'}>
            <div className="formular">
              <ZuordnungFelder {...auswahl} onChange={setAuswahl} />
              <label>
                Beschreibung (optional)
                <input value={beschreibung} onChange={(e) => setBeschreibung(e.target.value)} placeholder="Woran arbeiten Sie?" />
              </label>
              <button
                className="primaer start"
                disabled={!auswahl.projektId || !auswahl.taetigkeitId}
                onClick={() => starten(auswahl, beschreibung)}
              >
                Start
              </button>
              {(!auswahl.projektId || !auswahl.taetigkeitId) && (
                <p className="leise zentriert">Wählen Sie Projekt und Tätigkeit, um zu starten.</p>
              )}
            </div>
          </Karte>
        </>
      )}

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
