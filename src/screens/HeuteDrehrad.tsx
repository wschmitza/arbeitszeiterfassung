import { useEffect, useMemo, useState } from 'react'
import { useIch, useStore } from '../store'
import { Karte, useZuordnungText } from '../components'
import { dauer, heute, stoppuhr, uhrzeit } from '../format'
import { useUi } from '../ui'
import { IconPauseGross, IconPlay, IconPlayGross, IconStopp } from '../icons'
import { Drehrad, type DrehradEintrag } from '../Drehrad'
import { eintragAus, fortsetzen, laufzeitMs, pausieren } from '../timer'
import type { LaufenderTimer } from '../types'
import { geltendesKontingent } from '../kontingent'
import { KontingentBalken } from '../KontingentBalken'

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

  // Gemerkte Auswahl der Walzen; sie hat Vorrang vor „Zuletzt“
  const speicher = `zeiterfassung-auswahl-${ich.id}`
  const gueltig = (a?: Auswahl | null): a is Auswahl =>
    !!a && !!daten.projekte.find((p) => p.id === a.projektId && p.aktiv) && !!daten.taetigkeiten.find((t) => t.id === a.taetigkeitId) &&
    (!a.unterprojektId || !!daten.unterprojekte.find((u) => u.id === a.unterprojektId && u.projektId === a.projektId))
  const ersteAuswahl = (): Auswahl => {
    try {
      const g = JSON.parse(localStorage.getItem(speicher) ?? 'null') as Auswahl | null
      if (gueltig(g)) return g
    } catch { /* ungültig, dann Standard */ }
    const p = daten.projekte.find((x) => x.aktiv)
    return zuletzt[0] ?? { projektId: p?.id ?? '', taetigkeitId: daten.taetigkeiten[0]?.id ?? '' }
  }
  const [auswahl, setAuswahlRoh] = useState<Auswahl>(ersteAuswahl)
  const setAuswahl = (f: (a: Auswahl) => Auswahl) =>
    setAuswahlRoh((a) => {
      const n = f(a)
      localStorage.setItem(speicher, JSON.stringify(n))
      return n
    })

  const kundeId = daten.projekte.find((p) => p.id === auswahl.projektId)?.kundeId ?? ''

  // Einträge der Walzen
  const kundenRad: DrehradEintrag[] = daten.kunden
    .filter((k) => daten.projekte.some((p) => p.kundeId === k.id && p.aktiv))
    .map((k) => ({ id: k.id, text: k.name }))
  const projektRad: DrehradEintrag[] = useMemo(() => {
    const r: DrehradEintrag[] = []
    for (const p of daten.projekte.filter((x) => x.kundeId === kundeId && x.aktiv)) {
      r.push({ id: p.id, text: p.name })
      for (const u of daten.unterprojekte.filter((x) => x.projektId === p.id)) r.push({ id: `${p.id}|${u.id}`, text: `› ${u.name}`, eingerueckt: true })
    }
    return r
  }, [daten.projekte, daten.unterprojekte, kundeId])
  const taetigkeitRad: DrehradEintrag[] = daten.taetigkeiten.map((t) => ({ id: t.id, text: t.name }))

  const bereit = !!auswahl.projektId && !!auswahl.taetigkeitId
  const taetigkeit = (id: string) => daten.taetigkeiten.find((t) => t.id === id)?.name ?? ''

  const setzeTimer = (neu?: LaufenderTimer) =>
    aendern((d) => ({ ...d, timer: [...d.timer.filter((t) => t.mitarbeiterId !== ich.id), ...(neu ? [neu] : [])] }))

  const starten = (a: Auswahl) => {
    setAuswahl(() => a)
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

  // Was der große Knopf anzeigt: laufender Timer oder Auswahl der Walzen
  const quelle = timer ?? (bereit ? auswahl : undefined)
  const anzeige = quelle && (() => {
    const p = daten.projekte.find((x) => x.id === quelle.projektId)
    const u = daten.unterprojekte.find((x) => x.id === quelle.unterprojektId)
    return {
      kunde: daten.kunden.find((k) => k.id === p?.kundeId)?.name ?? '',
      projekt: [p?.name, u?.name].filter(Boolean).join(' › '),
      taetigkeit: taetigkeit(quelle.taetigkeitId),
    }
  })()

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
          {anzeige && (
            <span className="knopf-text">
              <span className="knopf-kunde">{anzeige.kunde}</span>
              <span className="knopf-projekt">{anzeige.projekt}</span>
              <span className="knopf-taetigkeit">{anzeige.taetigkeit}</span>
            </span>
          )}
          {timer && (
            <span className="knopf-zeit" role="timer">
              {stoppuhr(laufzeitMs(timer, jetzt) / 1000)}
            </span>
          )}
        </button>
        <div className="knopf-hinweis">
          {timer ? (
            <span className="leise">
              seit {uhrzeit(new Date(timer.start))} Uhr{timer.pausiertSeit ? ' · pausiert' : ''}
            </span>
          ) : bereit ? (
            <span className="leise">Zum Starten tippen</span>
          ) : (
            <span className="leise">Legen Sie zuerst ein Projekt an.</span>
          )}
        </div>
        {quelle &&
          (() => {
            const k = geltendesKontingent(daten, quelle.projektId, quelle.unterprojektId, timer ? Math.round(laufzeitMs(timer, jetzt) / 60000) : 0)
            return (
              k && (
                <div className="knopf-kontingent" title={`Kontingent ${k.ebene}`}>
                  <KontingentBalken stand={k.stand} />
                </div>
              )
            )
          })()}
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
          <Karte titel="Kunde, Projekt und Tätigkeit">
            <div className="drehrad-spalte kunden-walze">
              <span className="drehrad-titel">Kunde</span>
              <Drehrad
                label="Kunde"
                eintraege={kundenRad}
                wert={kundeId}
                onChange={(id) => {
                  const p = daten.projekte.find((x) => x.kundeId === id && x.aktiv)
                  if (p) setAuswahl((a) => ({ ...a, projektId: p.id, unterprojektId: undefined }))
                }}
              />
            </div>
            <div className="drehraeder">
              <div className="drehrad-spalte breit">
                <span className="drehrad-titel">Projekt · Unterprojekt</span>
                <Drehrad
                  key={kundeId}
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
