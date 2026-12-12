import { useState, type ReactNode } from 'react'
import { useStore } from '../store'
import { Karte } from '../components'
import { euro, neueId, optZahl } from '../format'
import { beispieldaten } from '../beispieldaten'
import { Sheet, useUi } from '../ui'
import { IconChevron } from '../icons'
import { DarstellungWahl } from '../DarstellungWahl'
import { kontingentStand } from '../kontingent'
import { KontingentBalken } from '../KontingentBalken'
import { StartseiteWahl } from '../StartseiteWahl'
import { TAKTUNGEN, type AppDaten, type Kunde, type Mitarbeiter, type Projekt, type Taetigkeit, type Taktung, type Unterprojekt } from '../types'

type Bereich = 'kunden' | 'projekte' | 'taetigkeiten' | 'mitarbeiter' | 'einstellungen'

const BEREICHE: Array<[Bereich, string]> = [
  ['kunden', 'Kunden'],
  ['projekte', 'Projekte'],
  ['taetigkeiten', 'Tätigkeiten'],
  ['mitarbeiter', 'Mitarbeiter'],
  ['einstellungen', 'Einstellungen'],
]

export function Stammdaten() {
  const [bereich, setBereich] = useState<Bereich>('kunden')
  return (
    <>
      <div className="reiter" role="tablist">
        {BEREICHE.map(([id, text]) => (
          <button key={id} role="tab" aria-selected={bereich === id} className={bereich === id ? 'aktiv' : ''} onClick={() => setBereich(id)}>
            {text}
          </button>
        ))}
      </div>
      {bereich === 'kunden' && <Kunden />}
      {bereich === 'projekte' && <Projekte />}
      {bereich === 'taetigkeiten' && <Taetigkeiten />}
      {bereich === 'mitarbeiter' && <MitarbeiterListe />}
      {bereich === 'einstellungen' && <Einstellungen />}
    </>
  )
}

/** Speichert ein Objekt in einer Liste: neu anhängen oder per id ersetzen. */
function upsert<T extends { id: string }>(liste: T[], obj: T): T[] {
  return obj.id && liste.some((x) => x.id === obj.id)
    ? liste.map((x) => (x.id === obj.id ? obj : x))
    : [...liste, { ...obj, id: obj.id || neueId() }]
}

const satzText = (n?: number) => (n === undefined ? '' : `${euro(n)}/h`)

/** Eingabemaske als Sheet; Löschen steht unten, rot und benannt. */
function FormSheet(props: {
  titel: string
  ok: boolean
  onSichern: () => void
  onAbbrechen: () => void
  onLoeschen?: () => void
  loeschenText?: string
  hinweis?: string
  children: ReactNode
}) {
  return (
    <Sheet titel={props.titel} onAbbrechen={props.onAbbrechen} onSichern={props.onSichern} sichernAktiv={props.ok}>
      <div className="formular">
        {props.children}
        {props.hinweis && <p className="leise">{props.hinweis}</p>}
        {props.onLoeschen && (
          <button className="gefahr breit" onClick={props.onLoeschen}>
            {props.loeschenText ?? 'Löschen'}
          </button>
        )}
      </div>
    </Sheet>
  )
}

/** Antippbare Listenzeile mit Chevron (lists-and-tables.md › Mobile). */
function Zeile({ onClick, titel, unter, rechts }: { onClick: () => void; titel: ReactNode; unter?: ReactNode; rechts?: ReactNode }) {
  return (
    <li>
      <button className="zeilen-knopf" onClick={onClick}>
        <span className="zeile-text">
          <strong>{titel}</strong>
          {unter && <span className="leise">{unter}</span>}
        </span>
        {rechts && <span className="leise rechts-text">{rechts}</span>}
        <IconChevron />
      </button>
    </li>
  )
}

function TaktungFeld({ wert, onChange, leerText }: { wert?: Taktung; onChange: (t?: Taktung) => void; leerText: string }) {
  return (
    <label>
      Taktung
      <select value={wert ?? ''} onChange={(e) => onChange(e.target.value ? (Number(e.target.value) as Taktung) : undefined)}>
        <option value="">{leerText}</option>
        {TAKTUNGEN.map((t) => (
          <option key={t} value={t}>
            {t} Minuten
          </option>
        ))}
      </select>
    </label>
  )
}

function SatzFeld({ wert, onChange, hinweis }: { wert?: number; onChange: (n?: number) => void; hinweis: string }) {
  const [text, setText] = useState(wert === undefined ? '' : String(wert))
  return (
    <label>
      Stundensatz in € (optional)
      <input
        inputMode="decimal"
        value={text}
        placeholder={hinweis}
        onChange={(e) => {
          setText(e.target.value)
          onChange(optZahl(e.target.value))
        }}
      />
    </label>
  )
}

function StundenFeld({ wert, onChange }: { wert?: number; onChange: (n?: number) => void }) {
  const [text, setText] = useState(wert === undefined ? '' : String(wert).replace('.', ','))
  return (
    <label>
      Stundenkontingent (optional)
      <input
        inputMode="decimal"
        value={text}
        placeholder="z. B. 40"
        onChange={(e) => {
          setText(e.target.value)
          const n = optZahl(e.target.value)
          onChange(n && n > 0 ? n : undefined)
        }}
      />
      <span className="leise klein-text">Vorgegebene Stunden; die App zeigt, wie viele noch verbleiben.</span>
    </label>
  )
}

/* ---------- Kunden ---------- */

function Kunden() {
  const { daten, aendern } = useStore()
  const { melden } = useUi()
  const [edit, setEdit] = useState<Kunde | null>(null)
  const benutzt = !!edit && daten.projekte.some((p) => p.kundeId === edit.id)
  return (
    <>
      <Karte titel="Kunden" aktion={<button className="primaer" onClick={() => setEdit({ id: '', name: '', anschrift: '' })}>+ Kunde</button>}>
        <ul className="liste">
          {daten.kunden.map((k) => (
            <Zeile
              key={k.id}
              onClick={() => setEdit(k)}
              titel={k.name}
              unter={k.anschrift}
              rechts={`${satzText(k.stundensatz)}${k.taktung ? ` · ${k.taktung} Min.` : ''}`}
            />
          ))}
        </ul>
      </Karte>
      {edit && (
        <FormSheet
          titel={edit.id ? 'Kunde' : 'Neuer Kunde'}
          ok={!!edit.name.trim()}
          onAbbrechen={() => setEdit(null)}
          onSichern={() => {
            aendern((d) => ({ ...d, kunden: upsert(d.kunden, edit) }))
            setEdit(null)
            melden('Kunde gesichert')
          }}
          onLoeschen={
            edit.id && !benutzt
              ? () => {
                  const alt = edit
                  aendern((d) => ({ ...d, kunden: d.kunden.filter((k) => k.id !== alt.id) }))
                  setEdit(null)
                  melden('Kunde gelöscht', { text: 'Widerrufen', ausfuehren: () => aendern((d) => ({ ...d, kunden: [...d.kunden, alt] })) })
                }
              : undefined
          }
          loeschenText="Kunde löschen"
          hinweis={benutzt ? 'Kunden mit Projekten können nicht gelöscht werden.' : undefined}
        >
          <label>
            Name
            <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </label>
          <label>
            Anschrift
            <input value={edit.anschrift} onChange={(e) => setEdit({ ...edit, anschrift: e.target.value })} />
          </label>
          <label>
            USt-IdNr.
            <input value={edit.ustId ?? ''} onChange={(e) => setEdit({ ...edit, ustId: e.target.value || undefined })} />
          </label>
          <SatzFeld wert={edit.stundensatz} onChange={(n) => setEdit({ ...edit, stundensatz: n })} hinweis="sonst Standardsatz" />
          <TaktungFeld wert={edit.taktung} onChange={(t) => setEdit({ ...edit, taktung: t })} leerText="Standard verwenden" />
        </FormSheet>
      )}
    </>
  )
}

/* ---------- Projekte und Unterprojekte ---------- */

function Projekte() {
  const { daten, aendern } = useStore()
  const { melden } = useUi()
  const [edit, setEdit] = useState<Projekt | null>(null)
  const [upEdit, setUpEdit] = useState<Unterprojekt | null>(null)
  const upBenutzt = !!upEdit && daten.eintraege.some((e) => e.unterprojektId === upEdit.id)

  return (
    <>
      {daten.kunden.map((k) => (
        <Karte key={k.id} titel={k.name} aktion={<button onClick={() => setEdit({ id: '', kundeId: k.id, name: '', nummer: '', aktiv: true })}>+ Projekt</button>}>
          <ul className="liste">
            {daten.projekte
              .filter((p) => p.kundeId === k.id)
              .map((p) => (
                <li key={p.id} className="projekt">
                  <button className="zeilen-knopf" onClick={() => setEdit(p)}>
                    <span className="zeile-text">
                      <strong>
                        {p.nummer} · {p.name}
                      </strong>
                      {!p.aktiv && <span className="leise">inaktiv</span>}
                      {(() => {
                        const st = kontingentStand(daten, p.id)
                        return st && <KontingentBalken stand={st} kompakt />
                      })()}
                    </span>
                    <span className="leise rechts-text">{satzText(p.stundensatz)}</span>
                    <IconChevron />
                  </button>
                  <ul className="unterliste">
                    {daten.unterprojekte
                      .filter((u) => u.projektId === p.id)
                      .map((u) => (
                        <li key={u.id}>
                          <button className="zeilen-knopf unter" onClick={() => setUpEdit(u)}>
                            <span className="zeile-text">
                              {u.name}
                              {(() => {
                                const st = kontingentStand(daten, p.id, u.id)
                                return st && <KontingentBalken stand={st} kompakt />
                              })()}
                            </span>
                            <span className="leise rechts-text">{satzText(u.stundensatz)}</span>
                            <IconChevron />
                          </button>
                        </li>
                      ))}
                    <li>
                      <button className="text-knopf klein" onClick={() => setUpEdit({ id: '', projektId: p.id, name: '' })}>
                        + Unterprojekt
                      </button>
                    </li>
                  </ul>
                </li>
              ))}
          </ul>
        </Karte>
      ))}

      {edit && (
        <FormSheet
          titel={edit.id ? 'Projekt' : 'Neues Projekt'}
          ok={!!edit.name.trim() && !!edit.kundeId}
          onAbbrechen={() => setEdit(null)}
          onSichern={() => {
            aendern((d) => ({ ...d, projekte: upsert(d.projekte, edit) }))
            setEdit(null)
            melden('Projekt gesichert')
          }}
        >
          <label>
            Kunde
            <select value={edit.kundeId} onChange={(e) => setEdit({ ...edit, kundeId: e.target.value })}>
              <option value="">– bitte wählen –</option>
              {daten.kunden.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Projektnummer
            <input value={edit.nummer} onChange={(e) => setEdit({ ...edit, nummer: e.target.value })} />
          </label>
          <label>
            Name
            <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </label>
          <SatzFeld wert={edit.stundensatz} onChange={(n) => setEdit({ ...edit, stundensatz: n })} hinweis="sonst Satz von Mitarbeiter oder Kunde" />
          <StundenFeld wert={edit.kontingentStunden} onChange={(n) => setEdit({ ...edit, kontingentStunden: n })} />
          <TaktungFeld wert={edit.taktung} onChange={(t) => setEdit({ ...edit, taktung: t })} leerText="wie beim Kunden" />
          <label className="schalter-zeile">
            <span>Aktiv (in der Zeiterfassung wählbar)</span>
            <input type="checkbox" role="switch" className="schalter" checked={edit.aktiv} onChange={(e) => setEdit({ ...edit, aktiv: e.target.checked })} />
          </label>
        </FormSheet>
      )}

      {upEdit && (
        <FormSheet
          titel={upEdit.id ? 'Unterprojekt' : 'Neues Unterprojekt'}
          ok={!!upEdit.name.trim()}
          onAbbrechen={() => setUpEdit(null)}
          onSichern={() => {
            aendern((d) => ({ ...d, unterprojekte: upsert(d.unterprojekte, upEdit) }))
            setUpEdit(null)
            melden('Unterprojekt gesichert')
          }}
          onLoeschen={
            upEdit.id && !upBenutzt
              ? () => {
                  const alt = upEdit
                  aendern((d) => ({ ...d, unterprojekte: d.unterprojekte.filter((u) => u.id !== alt.id) }))
                  setUpEdit(null)
                  melden('Unterprojekt gelöscht', { text: 'Widerrufen', ausfuehren: () => aendern((d) => ({ ...d, unterprojekte: [...d.unterprojekte, alt] })) })
                }
              : undefined
          }
          loeschenText="Unterprojekt löschen"
          hinweis={upBenutzt ? 'Unterprojekte mit erfassten Zeiten können nicht gelöscht werden.' : undefined}
        >
          <label>
            Name
            <input value={upEdit.name} onChange={(e) => setUpEdit({ ...upEdit, name: e.target.value })} />
          </label>
          <SatzFeld wert={upEdit.stundensatz} onChange={(n) => setUpEdit({ ...upEdit, stundensatz: n })} hinweis="sonst Satz des Projekts" />
          <StundenFeld wert={upEdit.kontingentStunden} onChange={(n) => setUpEdit({ ...upEdit, kontingentStunden: n })} />
        </FormSheet>
      )}
    </>
  )
}

/* ---------- Tätigkeiten ---------- */

function Taetigkeiten() {
  const { daten, aendern } = useStore()
  const { melden } = useUi()
  const [edit, setEdit] = useState<Taetigkeit | null>(null)
  const benutzt = !!edit && daten.eintraege.some((e) => e.taetigkeitId === edit.id)
  return (
    <>
      <Karte titel="Tätigkeiten" aktion={<button className="primaer" onClick={() => setEdit({ id: '', name: '', abrechenbar: true })}>+ Tätigkeit</button>}>
        <ul className="liste">
          {daten.taetigkeiten.map((t) => (
            <Zeile key={t.id} onClick={() => setEdit(t)} titel={t.name} rechts={t.abrechenbar ? 'abrechenbar' : 'nicht abrechenbar'} />
          ))}
        </ul>
      </Karte>
      {edit && (
        <FormSheet
          titel={edit.id ? 'Tätigkeit' : 'Neue Tätigkeit'}
          ok={!!edit.name.trim()}
          onAbbrechen={() => setEdit(null)}
          onSichern={() => {
            aendern((d) => ({ ...d, taetigkeiten: upsert(d.taetigkeiten, edit) }))
            setEdit(null)
            melden('Tätigkeit gesichert')
          }}
          onLoeschen={
            edit.id && !benutzt
              ? () => {
                  const alt = edit
                  aendern((d) => ({ ...d, taetigkeiten: d.taetigkeiten.filter((t) => t.id !== alt.id) }))
                  setEdit(null)
                  melden('Tätigkeit gelöscht', { text: 'Widerrufen', ausfuehren: () => aendern((d) => ({ ...d, taetigkeiten: [...d.taetigkeiten, alt] })) })
                }
              : undefined
          }
          loeschenText="Tätigkeit löschen"
          hinweis={benutzt ? 'Tätigkeiten mit erfassten Zeiten können nicht gelöscht werden.' : undefined}
        >
          <label>
            Name
            <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </label>
          <label className="schalter-zeile">
            <span>Abrechenbar</span>
            <input type="checkbox" role="switch" className="schalter" checked={edit.abrechenbar} onChange={(e) => setEdit({ ...edit, abrechenbar: e.target.checked })} />
          </label>
        </FormSheet>
      )}
    </>
  )
}

/* ---------- Mitarbeiter ---------- */

function MitarbeiterListe() {
  const { daten, aendern } = useStore()
  const { melden } = useUi()
  const [edit, setEdit] = useState<Mitarbeiter | null>(null)
  return (
    <>
      <Karte titel="Mitarbeiter" aktion={<button className="primaer" onClick={() => setEdit({ id: '', name: '', rolle: 'mitarbeiter' })}>+ Mitarbeiter</button>}>
        <ul className="liste">
          {daten.mitarbeiter.map((m) => (
            <Zeile key={m.id} onClick={() => setEdit(m)} titel={m.name} unter={m.rolle === 'abrechner' ? 'Abrechner' : 'Mitarbeiter'} rechts={satzText(m.stundensatz)} />
          ))}
        </ul>
      </Karte>
      {edit && (
        <FormSheet
          titel={edit.id ? 'Mitarbeiter' : 'Neuer Mitarbeiter'}
          ok={!!edit.name.trim()}
          onAbbrechen={() => setEdit(null)}
          onSichern={() => {
            aendern((d) => ({ ...d, mitarbeiter: upsert(d.mitarbeiter, edit) }))
            setEdit(null)
            melden('Mitarbeiter gesichert')
          }}
        >
          <label>
            Name
            <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </label>
          <div className="umschalter" role="radiogroup" aria-label="Rolle">
            {(['mitarbeiter', 'abrechner'] as const).map((r) => (
              <button key={r} role="radio" aria-checked={edit.rolle === r} className={edit.rolle === r ? 'aktiv' : ''} onClick={() => setEdit({ ...edit, rolle: r })}>
                {r === 'abrechner' ? 'Abrechner' : 'Mitarbeiter'}
              </button>
            ))}
          </div>
          <SatzFeld wert={edit.stundensatz} onChange={(n) => setEdit({ ...edit, stundensatz: n })} hinweis="sonst Satz des Kunden" />
        </FormSheet>
      )}
    </>
  )
}

/* ---------- Einstellungen und Datensicherung ---------- */

function Einstellungen() {
  const { daten, aendern, ersetzen } = useStore()
  const { bestaetigen, melden } = useUi()
  const e = daten.einstellungen
  const setE = (teil: Partial<AppDaten['einstellungen']>) => aendern((d) => ({ ...d, einstellungen: { ...d.einstellungen, ...teil } }))
  const setFirma = (teil: Partial<AppDaten['einstellungen']['firma']>) => setE({ firma: { ...e.firma, ...teil } })

  const exportieren = () => {
    const blob = new Blob([JSON.stringify(daten, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `zeiterfassung-sicherung-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    melden('Sicherung heruntergeladen')
  }

  const importieren = async (datei?: File) => {
    if (!datei) return
    let d: AppDaten
    try {
      d = JSON.parse(await datei.text()) as AppDaten
      if (d.version !== 1 || !Array.isArray(d.eintraege)) throw new Error('Format')
    } catch {
      melden('Die Datei ist keine gültige Sicherung.')
      return
    }
    const ok = await bestaetigen({
      titel: 'Sicherung laden?',
      text: 'Alle Daten in diesem Browser werden durch die Sicherung ersetzt.',
      aktion: 'Ersetzen',
      destruktiv: true,
    })
    if (ok) {
      ersetzen({ ...d, rechnungen: d.rechnungen ?? [] })
      melden('Sicherung geladen')
    }
  }

  const zuruecksetzen = async () => {
    const ok = await bestaetigen({
      titel: 'Beispieldaten zurücksetzen?',
      text: 'Alle Einträge, Rechnungen und Änderungen in diesem Browser gehen verloren.',
      aktion: 'Zurücksetzen',
      destruktiv: true,
    })
    if (ok) {
      ersetzen(beispieldaten())
      melden('Beispieldaten geladen')
    }
  }

  return (
    <>
      <Karte titel="Darstellung">
        <DarstellungWahl />
      </Karte>
      <Karte titel="Startseite">
        <StartseiteWahl />
      </Karte>
      <Karte titel="Abrechnung">
        <div className="formular">
          <label>
            Standard-Stundensatz in €
            <input inputMode="decimal" value={e.standardStundensatz} onChange={(x) => setE({ standardStundensatz: optZahl(x.target.value) ?? 0 })} />
          </label>
          <label>
            Standard-Taktung
            <select value={e.standardTaktung} onChange={(x) => setE({ standardTaktung: Number(x.target.value) as Taktung })}>
              {TAKTUNGEN.map((t) => (
                <option key={t} value={t}>
                  {t} Minuten
                </option>
              ))}
            </select>
          </label>
          <p className="leise">Vorrang der Stundensätze: Unterprojekt, dann Projekt, dann Mitarbeiter, dann Kunde, dann dieser Standardsatz.</p>
        </div>
      </Karte>
      <Karte titel="Eigene Firma (Rechnungsabsender)">
        <div className="formular">
          <label>
            Name
            <input value={e.firma.name} onChange={(x) => setFirma({ name: x.target.value })} />
          </label>
          <label>
            Anschrift
            <input value={e.firma.anschrift} onChange={(x) => setFirma({ anschrift: x.target.value })} />
          </label>
          <label>
            USt-IdNr.
            <input value={e.firma.ustId} onChange={(x) => setFirma({ ustId: x.target.value })} />
          </label>
          <label>
            IBAN
            <input value={e.firma.iban} onChange={(x) => setFirma({ iban: x.target.value })} />
          </label>
        </div>
      </Karte>
      <Karte titel="Daten">
        <p className="leise">Die Daten liegen nur in diesem Browser. Sichern Sie sie bei Bedarf als Datei.</p>
        <div className="knopfreihe">
          <button onClick={exportieren}>Sicherung herunterladen</button>
          <label className="knopf">
            Sicherung laden
            <input type="file" accept="application/json" hidden onChange={(x) => void importieren(x.target.files?.[0])} />
          </label>
          <button className="gefahr" onClick={() => void zuruecksetzen()}>
            Beispieldaten zurücksetzen
          </button>
        </div>
      </Karte>
    </>
  )
}
