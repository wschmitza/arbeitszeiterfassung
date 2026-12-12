import { useEffect, useMemo, useState } from 'react'
import { useIch, useStore } from '../store'
import { Karte, useZuordnungText } from '../components'
import { dauer, heute, stoppuhr, uhrzeit } from '../format'
import { useUi } from '../ui'
import { IconPauseGross, IconPlay, IconPlayGross, IconStopp } from '../icons'
import { Drehrad, type DrehradEintrag } from '../Drehrad'
import { eintragAus, fortsetzen, laufzeitMs, pausieren } from '../timer'
import type { LaufenderTimer } from '../types'

type Auswahl = { projektId: string; unterprojektId?: string; taetigkeitId: string }

// Projekt und Unterprojekt teilen sich ein Drehrad: "p1" bzw. "p1|u2"
const schluessel = (a: { projektId: string; unterprojektId?: string }) => (a.unterprojektId ? `${a.projektId}|${a.unterprojektId}` : a.projektId)

/** Startseite nach der Skizze des Vorstands: großer Knopf oben, zuletzt genutzte Projekte, Drehräder. */
export function HeuteDrehrad() {
  const { daten, aendern } = useStore()
  const ich = useIch()
  const zuordnung = useZuordnungText()
  const { melden } = useUi()
  const timer = daten.timer.find((t) => t.mitarbeiterId === ich.id)
  const [jetzt, setJetzt] = useState(() => Date.now())
  const [beschreibung, setBeschreibung] = useState('')

  useEffect(() => {
    if (!timer || timer.pausiertSeit) return
    const i = setInterval(() => setJetzt(Date.now()), 1000)
    return () => clearInterval(i)
  }, [timer])

  // Zuletzt genutzte Kombinationen (die zwei neuesten)
  const zuletzt = useMemo(() => {
    const liste: Auswahl[] = []
    const eigene = daten.eintraege
      .filter((e) => e.mitarbeiterId === ich.id)
      .sort((a, b) => b.datum.localeCompare(a.datum) || (b.beginn ?? '').localeCompare(a.beginn ?? ''))
    for (const e of eigene) {
      if (!daten.projekte.find((p) => p.id === e.projektId)?.aktiv) continue
      if (liste.some((z) => z.projektId === e.projektId && z.unterprojektId === e.unterprojektId && z.taetigkeitId === e.taetigkeitId)) continue
      liste.push({ projektId: e.projektId, unterprojektId: e.unterprojektId, taetigkeitId: e.taetigkeitId })
      if (liste.length === 2) break
    }
    return liste
  }, [daten.eintraege, daten.projekte, ich.id])

  // Einträge der Drehräder
  const projektRad: DrehradEintrag[] = useMemo(() => {
    const r: DrehradEintrag[] = []
    for (const k of daten.kunden)
      for (const p of daten.projekte.filter((x) => x.kundeId === k.id && x.aktiv)) {
        r.push({ id: p.id, text: p.name })
        for (const u of daten.unterprojekte.filter((x) => x.projektId === p.id)) r.push({ id: `${p.id}|${u.id}`, text: `› ${u.name}`, eingerueckt: true })
      }
    return r
  }, [daten.kunden, daten.projekte, daten.unterprojekte])
  const taetigkeitRad: DrehradEintrag[] = daten.taetigkeiten.map((t) => ({ id: t.id, text: t.name }))

  const [auswahl, setAuswahl] = useState<Auswahl>(() => zuletzt[0] ?? { projektId: projektRad[0]?.id ?? '', taetigkeitId: taetigkeitRad[0]?.id ?? '' })
  const bereit = !!auswahl.projektId && !!auswahl.taetigkeitId
  const taetigkeit = (id: string) => daten.taetigkeiten.find((t) => t.id === id)?.name ?? ''

  const setzeTimer = (neu?: LaufenderTimer) =>
    aendern((d) => ({ ...d, timer: [...d.timer.filter((t) => t.mitarbeiterId !== ich.id), ...(neu ? [neu] : [])] }))

  const starten = (a: Auswahl) => {
    setzeTimer({ mitarbeiterId: ich.id, ...a, beschreibung, start: new Date().toISOString() })
    setJetzt(Date.now())
  }

  const hauptknopf = () => {
    if (!timer) return bereit && starten(auswahl)
    setzeTimer(timer.pausiertSeit ? fortsetzen(timer) : pausieren(timer))
    setJetzt(Date.now())
  }

  const beenden = () => {
    if (!timer) return
    const eintrag = eintragAus(timer)
    aendern((d) => ({
      ...d,
      timer: d.timer.filter((t) => t.mitarbeiterId !== ich.id),
      eintraege: [...d.eintraege, eintrag],
    }))
    setBeschreibung('')
    melden(`Eintrag gesichert · ${dauer(eintrag.minuten)}`)
  }

  const verwerfen = () => {
    const alt = timer
    setzeTimer(undefined)
    if (alt) melden('Timer verworfen', { text: 'Widerrufen', ausfuehren: () => setzeTimer(alt) })
  }

  const zustand = !timer ? 'bereit' : timer.pausiertSeit ? 'pausiert' : 'laeuft'
  const knopfText = { bereit: 'Starten', laeuft: 'Pausieren', pausiert: 'Fortsetzen' }[zustand]

  const heutige = daten.eintraege
    .filter((e) => e.mitarbeiterId === ich.id && e.datum === heute())
    .sort((a, b) => (a.beginn ?? '').localeCompare(b.beginn ?? ''))
  const summe = heutige.reduce((s, e) => s + e.minuten, 0)

  return (
    <>
      <section className="grosser-start" aria-label="Zeiterfassung">
        <button className={`grosser-knopf ${zustand}`} onClick={hauptknopf} disabled={!timer && !bereit} aria-label={knopfText}>
          {zustand === 'laeuft' ? <IconPauseGross /> : <IconPlayGross />}
          {timer && (
            <span className="knopf-zeit" role="timer">
              {stoppuhr(laufzeitMs(timer, jetzt) / 1000)}
            </span>
          )}
        </button>
        <div className="knopf-hinweis">
          {timer ? (
            <>
              <strong>{zuordnung(timer.projektId, timer.unterprojektId)}</strong>
              <span className="leise">
                {taetigkeit(timer.taetigkeitId)} · seit {uhrzeit(new Date(timer.start))} Uhr{timer.pausiertSeit ? ' · pausiert' : ''}
              </span>
            </>
          ) : bereit ? (
            <>
              <strong>{zuordnung(auswahl.projektId, auswahl.unterprojektId)}</strong>
              <span className="leise">{taetigkeit(auswahl.taetigkeitId)} · zum Starten tippen</span>
            </>
          ) : (
            <span className="leise">Legen Sie zuerst ein Projekt an.</span>
          )}
        </div>
        {timer && (
          <div className="knopfreihe zentriert-reihe">
            <button className="primaer stopp beenden" onClick={beenden}>
              <IconStopp /> Beenden
            </button>
            <button className="text-knopf" onClick={verwerfen}>
              Verwerfen
            </button>
          </div>
        )}
      </section>

      {!timer && (
        <>
          {zuletzt.length > 0 && (
            <Karte titel="Zuletzt">
              <ul className="liste">
                {zuletzt.map((z) => (
                  <li key={`${schluessel(z)}-${z.taetigkeitId}`}>
                    <button className="zeilen-knopf" onClick={() => starten(z)}>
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

          <Karte titel="Projekt und Tätigkeit">
            <div className="drehraeder">
              <div className="drehrad-spalte breit">
                <span className="drehrad-titel">Projekt · Unterprojekt</span>
                <Drehrad
                  label="Projekt"
                  eintraege={projektRad}
                  wert={schluessel(auswahl)}
                  onChange={(id) => {
                    const [projektId, unterprojektId] = id.split('|')
                    setAuswahl((a) => ({ ...a, projektId, unterprojektId }))
                  }}
                />
              </div>
              <div className="drehrad-spalte">
                <span className="drehrad-titel">Tätigkeit</span>
                <Drehrad label="Tätigkeit" eintraege={taetigkeitRad} wert={auswahl.taetigkeitId} onChange={(taetigkeitId) => setAuswahl((a) => ({ ...a, taetigkeitId }))} />
              </div>
            </div>
            <label className="formular drehrad-beschreibung">
              Beschreibung (optional)
              <input value={beschreibung} onChange={(e) => setBeschreibung(e.target.value)} placeholder="Woran arbeiten Sie?" />
            </label>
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
