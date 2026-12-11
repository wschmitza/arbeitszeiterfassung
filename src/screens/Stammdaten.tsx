import { useState } from 'react'
import { useStore } from '../store'
import { Karte } from '../components'
import { euro, neueId, optZahl } from '../format'
import { beispieldaten } from '../beispieldaten'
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
      <div className="reiter">
        {BEREICHE.map(([id, text]) => (
          <button key={id} className={bereich === id ? 'aktiv' : ''} onClick={() => setBereich(id)}>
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

function FormKnoepfe({ ok, onSpeichern, onAbbrechen, onLoeschen }: { ok: boolean; onSpeichern: () => void; onAbbrechen: () => void; onLoeschen?: () => void }) {
  return (
    <div className="knopfreihe">
      <button className="primaer" disabled={!ok} onClick={onSpeichern}>
        Speichern
      </button>
      <button onClick={onAbbrechen}>Abbrechen</button>
      {onLoeschen && (
        <button className="gefahr" onClick={onLoeschen}>
          Löschen
        </button>
      )}
    </div>
  )
}

/* ---------- Kunden ---------- */

function Kunden() {
  const { daten, aendern } = useStore()
  const [edit, setEdit] = useState<Kunde | null>(null)
  if (edit) {
    const benutzt = daten.projekte.some((p) => p.kundeId === edit.id)
    return (
      <Karte titel={edit.id ? 'Kunde bearbeiten' : 'Neuer Kunde'}>
        <div className="formular">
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
          <FormKnoepfe
            ok={!!edit.name.trim()}
            onSpeichern={() => {
              aendern((d) => ({ ...d, kunden: upsert(d.kunden, edit) }))
              setEdit(null)
            }}
            onAbbrechen={() => setEdit(null)}
            onLoeschen={
              edit.id && !benutzt
                ? () => {
                    aendern((d) => ({ ...d, kunden: d.kunden.filter((k) => k.id !== edit.id) }))
                    setEdit(null)
                  }
                : undefined
            }
          />
          {benutzt && <p className="leise">Kunden mit Projekten können nicht gelöscht werden.</p>}
        </div>
      </Karte>
    )
  }
  return (
    <Karte titel="Kunden" aktion={<button className="primaer" onClick={() => setEdit({ id: '', name: '', anschrift: '' })}>+ Kunde</button>}>
      <ul className="liste">
        {daten.kunden.map((k) => (
          <li key={k.id} className="klickbar" onClick={() => setEdit(k)}>
            <div>
              <strong>{k.name}</strong>
              <span className="leise">{k.anschrift}</span>
            </div>
            <span className="leise">
              {satzText(k.stundensatz)}
              {k.taktung && ` · ${k.taktung}-Min.-Takt`}
            </span>
          </li>
        ))}
      </ul>
    </Karte>
  )
}

/* ---------- Projekte und Unterprojekte ---------- */

function Projekte() {
  const { daten, aendern } = useStore()
  const [edit, setEdit] = useState<Projekt | null>(null)
  const [upEdit, setUpEdit] = useState<Unterprojekt | null>(null)

  if (upEdit) {
    const benutzt = daten.eintraege.some((e) => e.unterprojektId === upEdit.id)
    return (
      <Karte titel={upEdit.id ? 'Unterprojekt bearbeiten' : 'Neues Unterprojekt'}>
        <div className="formular">
          <label>
            Name
            <input value={upEdit.name} onChange={(e) => setUpEdit({ ...upEdit, name: e.target.value })} />
          </label>
          <SatzFeld wert={upEdit.stundensatz} onChange={(n) => setUpEdit({ ...upEdit, stundensatz: n })} hinweis="sonst Satz des Projekts" />
          <FormKnoepfe
            ok={!!upEdit.name.trim()}
            onSpeichern={() => {
              aendern((d) => ({ ...d, unterprojekte: upsert(d.unterprojekte, upEdit) }))
              setUpEdit(null)
            }}
            onAbbrechen={() => setUpEdit(null)}
            onLoeschen={
              upEdit.id && !benutzt
                ? () => {
                    aendern((d) => ({ ...d, unterprojekte: d.unterprojekte.filter((u) => u.id !== upEdit.id) }))
                    setUpEdit(null)
                  }
                : undefined
            }
          />
        </div>
      </Karte>
    )
  }

  if (edit) {
    return (
      <Karte titel={edit.id ? 'Projekt bearbeiten' : 'Neues Projekt'}>
        <div className="formular">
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
          <TaktungFeld wert={edit.taktung} onChange={(t) => setEdit({ ...edit, taktung: t })} leerText="wie beim Kunden" />
          <label className="checkbox">
            <input type="checkbox" checked={edit.aktiv} onChange={(e) => setEdit({ ...edit, aktiv: e.target.checked })} />
            Aktiv (in der Zeiterfassung auswählbar)
          </label>
          <FormKnoepfe
            ok={!!edit.name.trim() && !!edit.kundeId}
            onSpeichern={() => {
              aendern((d) => ({ ...d, projekte: upsert(d.projekte, edit) }))
              setEdit(null)
            }}
            onAbbrechen={() => setEdit(null)}
          />
        </div>
      </Karte>
    )
  }

  return (
    <>
      {daten.kunden.map((k) => (
        <Karte
          key={k.id}
          titel={k.name}
          aktion={
            <button onClick={() => setEdit({ id: '', kundeId: k.id, name: '', nummer: '', aktiv: true })}>+ Projekt</button>
          }
        >
          <ul className="liste">
            {daten.projekte
              .filter((p) => p.kundeId === k.id)
              .map((p) => (
                <li key={p.id} className="projekt">
                  <div className="klickbar zeile-voll" onClick={() => setEdit(p)}>
                    <div>
                      <strong>
                        {p.nummer} · {p.name}
                      </strong>
                      {!p.aktiv && <span className="leise"> (inaktiv)</span>}
                    </div>
                    <span className="leise">{satzText(p.stundensatz)}</span>
                  </div>
                  <ul className="unterliste">
                    {daten.unterprojekte
                      .filter((u) => u.projektId === p.id)
                      .map((u) => (
                        <li key={u.id} className="klickbar" onClick={() => setUpEdit(u)}>
                          <span>↳ {u.name}</span>
                          <span className="leise">{satzText(u.stundensatz)}</span>
                        </li>
                      ))}
                    <li>
                      <button className="klein" onClick={() => setUpEdit({ id: '', projektId: p.id, name: '' })}>
                        + Unterprojekt
                      </button>
                    </li>
                  </ul>
                </li>
              ))}
          </ul>
        </Karte>
      ))}
    </>
  )
}

/* ---------- Tätigkeiten ---------- */

function Taetigkeiten() {
  const { daten, aendern } = useStore()
  const [edit, setEdit] = useState<Taetigkeit | null>(null)
  if (edit) {
    const benutzt = daten.eintraege.some((e) => e.taetigkeitId === edit.id)
    return (
      <Karte titel={edit.id ? 'Tätigkeit bearbeiten' : 'Neue Tätigkeit'}>
        <div className="formular">
          <label>
            Name
            <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={edit.abrechenbar} onChange={(e) => setEdit({ ...edit, abrechenbar: e.target.checked })} />
            Abrechenbar
          </label>
          <FormKnoepfe
            ok={!!edit.name.trim()}
            onSpeichern={() => {
              aendern((d) => ({ ...d, taetigkeiten: upsert(d.taetigkeiten, edit) }))
              setEdit(null)
            }}
            onAbbrechen={() => setEdit(null)}
            onLoeschen={
              edit.id && !benutzt
                ? () => {
                    aendern((d) => ({ ...d, taetigkeiten: d.taetigkeiten.filter((t) => t.id !== edit.id) }))
                    setEdit(null)
                  }
                : undefined
            }
          />
        </div>
      </Karte>
    )
  }
  return (
    <Karte titel="Tätigkeiten" aktion={<button className="primaer" onClick={() => setEdit({ id: '', name: '', abrechenbar: true })}>+ Tätigkeit</button>}>
      <ul className="liste">
        {daten.taetigkeiten.map((t) => (
          <li key={t.id} className="klickbar" onClick={() => setEdit(t)}>
            <strong>{t.name}</strong>
            <span className="leise">{t.abrechenbar ? 'abrechenbar' : 'nicht abrechenbar'}</span>
          </li>
        ))}
      </ul>
    </Karte>
  )
}

/* ---------- Mitarbeiter ---------- */

function MitarbeiterListe() {
  const { daten, aendern } = useStore()
  const [edit, setEdit] = useState<Mitarbeiter | null>(null)
  if (edit) {
    return (
      <Karte titel={edit.id ? 'Mitarbeiter bearbeiten' : 'Neuer Mitarbeiter'}>
        <div className="formular">
          <label>
            Name
            <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </label>
          <label>
            Rolle
            <select value={edit.rolle} onChange={(e) => setEdit({ ...edit, rolle: e.target.value as Mitarbeiter['rolle'] })}>
              <option value="mitarbeiter">Mitarbeiter</option>
              <option value="abrechner">Abrechner</option>
            </select>
          </label>
          <SatzFeld wert={edit.stundensatz} onChange={(n) => setEdit({ ...edit, stundensatz: n })} hinweis="sonst Satz des Kunden" />
          <FormKnoepfe
            ok={!!edit.name.trim()}
            onSpeichern={() => {
              aendern((d) => ({ ...d, mitarbeiter: upsert(d.mitarbeiter, edit) }))
              setEdit(null)
            }}
            onAbbrechen={() => setEdit(null)}
          />
        </div>
      </Karte>
    )
  }
  return (
    <Karte titel="Mitarbeiter" aktion={<button className="primaer" onClick={() => setEdit({ id: '', name: '', rolle: 'mitarbeiter' })}>+ Mitarbeiter</button>}>
      <ul className="liste">
        {daten.mitarbeiter.map((m) => (
          <li key={m.id} className="klickbar" onClick={() => setEdit(m)}>
            <div>
              <strong>{m.name}</strong>
              <span className="leise">{m.rolle === 'abrechner' ? 'Abrechner' : 'Mitarbeiter'}</span>
            </div>
            <span className="leise">{satzText(m.stundensatz)}</span>
          </li>
        ))}
      </ul>
    </Karte>
  )
}

/* ---------- Einstellungen und Datensicherung ---------- */

function Einstellungen() {
  const { daten, aendern, ersetzen } = useStore()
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
  }

  const importieren = (datei?: File) => {
    if (!datei) return
    datei.text().then((text) => {
      try {
        const d = JSON.parse(text) as AppDaten
        if (d.version !== 1 || !Array.isArray(d.eintraege)) throw new Error('Format')
        if (confirm('Alle aktuellen Daten durch die Sicherung ersetzen?')) ersetzen({ ...d, rechnungen: d.rechnungen ?? [] })
      } catch {
        alert('Die Datei ist keine gültige Sicherung.')
      }
    })
  }

  return (
    <>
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
          <p className="leise">
            Vorrang der Stundensätze: Unterprojekt, dann Projekt, dann Mitarbeiter, dann Kunde, dann dieser Standardsatz.
          </p>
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
            <input type="file" accept="application/json" hidden onChange={(x) => importieren(x.target.files?.[0])} />
          </label>
          <button
            className="gefahr"
            onClick={() => confirm('Alle Daten löschen und Beispieldaten neu laden?') && ersetzen(beispieldaten())}
          >
            Beispieldaten zurücksetzen
          </button>
        </div>
      </Karte>
    </>
  )
}
